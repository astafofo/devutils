(() => {
  const input = document.querySelector("#input");
  const output = document.querySelector("#output");
  const actions = document.querySelector("#actions");
  const title = document.querySelector("#tool-title");
  const inputLabel = document.querySelector("#input-label");
  const status = document.querySelector("#status");
  const tabs = [...document.querySelectorAll(".tool-tab")];
  let activeTool = "json";

  const configs = {
    json: { title: "JSON formatter", placeholder: '{"name":"Ada","active":true}', label: "JSON text", actions: [["Format JSON", formatJson], ["Minify JSON", minifyJson]] },
    base64: { title: "Base64 converter", placeholder: "Text to encode or Base64 to decode", label: "Text or Base64", actions: [["Encode to Base64", encodeBase64], ["Decode from Base64", decodeBase64]] },
    url: { title: "URL encoder", placeholder: "Text or URL-encoded value", label: "Text or encoded value", actions: [["Encode component", encodeUrl], ["Decode component", decodeUrl]] },
    uuid: { title: "UUID generator", placeholder: "Generate a random UUID v4", label: "No input needed", actions: [["Generate UUID", generateUuid]] },
    time: { title: "Timestamp converter", placeholder: "Unix timestamp in seconds or milliseconds", label: "Timestamp or date", actions: [["Timestamp → date", timestampToDate], ["Date → timestamp", dateToTimestamp]] },
    case: { title: "Text case converter", placeholder: "Type or paste text to transform", label: "Text", actions: [["UPPERCASE", text => text.toUpperCase()], ["lowercase", text => text.toLowerCase()], ["Title Case", titleCase], ["camelCase", camelCase], ["snake_case", snakeCase]] }
  };

  function report(message, isError = false, result = "") {
    output.value = result;
    status.textContent = message;
    status.classList.toggle("error", isError);
  }
  function useInput(callback) {
    const result = callback(input.value);
    report("Done. Output is ready to copy.", false, result);
  }
  function formatJson(value) {
    if (!value.trim()) throw new Error("Enter JSON to format.");
    return JSON.stringify(JSON.parse(value), null, 2);
  }
  function minifyJson(value) {
    if (!value.trim()) throw new Error("Enter JSON to minify.");
    return JSON.stringify(JSON.parse(value));
  }
  function encodeBase64(value) {
    if (!value) throw new Error("Enter text to encode.");
    const bytes = new TextEncoder().encode(value);
    let binary = "";
    bytes.forEach(byte => { binary += String.fromCharCode(byte); });
    return btoa(binary);
  }
  function decodeBase64(value) {
    if (!value.trim()) throw new Error("Enter Base64 text to decode.");
    const binary = atob(value.trim());
    const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  }
  function encodeUrl(value) { if (!value) throw new Error("Enter text to encode."); return encodeURIComponent(value); }
  function decodeUrl(value) { if (!value) throw new Error("Enter encoded text to decode."); return decodeURIComponent(value); }
  function generateUuid() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = [...bytes].map(byte => byte.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  function timestampToDate(value) {
    const number = Number(value.trim());
    if (!Number.isFinite(number)) throw new Error("Enter a numeric Unix timestamp.");
    const milliseconds = Math.abs(number) < 1e11 ? number * 1000 : number;
    const date = new Date(milliseconds);
    if (Number.isNaN(date.getTime())) throw new Error("Timestamp is outside the supported date range.");
    return `ISO 8601: ${date.toISOString()}\nLocal time: ${date.toLocaleString()}\nMilliseconds: ${date.getTime()}`;
  }
  function dateToTimestamp(value) {
    if (!value.trim()) throw new Error("Enter a date and time (ISO 8601 is recommended).");
    const milliseconds = Date.parse(value);
    if (!Number.isFinite(milliseconds)) throw new Error("Could not parse that date.");
    return `Seconds: ${Math.floor(milliseconds / 1000)}\nMilliseconds: ${milliseconds}\nISO 8601: ${new Date(milliseconds).toISOString()}`;
  }
  function words(value) { return value.trim().replace(/([a-z0-9])([A-Z])/g, "$1 $2").match(/[A-Za-z0-9]+/g) || []; }
  function titleCase(value) { return words(value).map(word => word[0].toUpperCase() + word.slice(1).toLowerCase()).join(" "); }
  function camelCase(value) {
    return words(value).map((word, index) => {
      const lower = word.toLowerCase();
      return index ? lower[0].toUpperCase() + lower.slice(1) : lower;
    }).join("");
  }
  function snakeCase(value) { return words(value).map(word => word.toLowerCase()).join("_"); }

  function selectTool(tool) {
    activeTool = tool;
    const config = configs[tool];
    title.textContent = config.title;
    inputLabel.textContent = config.label;
    input.placeholder = config.placeholder;
    input.disabled = tool === "uuid";
    output.value = "";
    status.textContent = "Choose an action to process your input.";
    status.classList.remove("error");
    tabs.forEach(tab => {
      const selected = tab.dataset.tool === tool;
      tab.classList.toggle("active", selected);
      tab.setAttribute("aria-current", selected ? "page" : "false");
    });
    actions.replaceChildren(...config.actions.map(([label, callback], index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `action-button${index ? " secondary" : ""}`;
      button.textContent = label;
      button.addEventListener("click", () => {
        try { useInput(callback); }
        catch (error) { report(error.message || "Unable to process this value.", true); }
      });
      return button;
    }));
    input.focus();
  }

  tabs.forEach(tab => tab.addEventListener("click", () => selectTool(tab.dataset.tool)));
  document.querySelector("#copy").addEventListener("click", async () => {
    if (!output.value) { report("There is no output to copy.", true); return; }
    try {
      await navigator.clipboard.writeText(output.value);
      status.textContent = "Copied to clipboard.";
      status.classList.remove("error");
    } catch {
      output.focus();
      output.select();
      report("Clipboard access was unavailable. Select the output and copy it manually.");
    }
  });
  selectTool(activeTool);
})();
