import { defineComponent, Teleport, shallowRef } from 'vue';
import { exportMermaid, importMermaid } from "./mermaid-codec.js";
const MermaidModal = defineComponent({
  name: "MermaidModal",
  inheritAttrs: false,
  props: ["onExport", "onImport"],
  setup(props) {
    const open = shallowRef(false);
    const tab = shallowRef("export");
    const copied = shallowRef(false);
    const exportedText = shallowRef("");
    const importText = shallowRef("");
    const feedback = shallowRef(null);
    const fileInputRef = shallowRef(null);
    return () => {
      const handleOpen = () => {
        const json = props.onExport();
        const mmd = exportMermaid(json);
        exportedText.value = mmd;
        importText.value = mmd;
        feedback.value = null;
        tab.value = "export";
        open.value = true;
      };
      const handleCopy = async () => {
        try {
          await navigator.clipboard.writeText(exportedText.value);
          copied.value = true;
          setTimeout(() => copied.value = false, 1800);
        } catch {
          feedback.value = {
            type: "error",
            message: "Clipboard copy failed — select and copy manually."
          };
        }
      };
      const handleDownload = () => {
        const blob = new Blob([exportedText.value], {
          type: "text/plain;charset=utf-8"
        });
        const href = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = href;
        a.download = "mindmap.mmd";
        a.click();
        URL.revokeObjectURL(href);
      };
      const handleFileLoad = e => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          importText.value = String(reader.result || "");
          feedback.value = null;
        };
        reader.readAsText(file);
        e.target.value = "";
      };
      const handleImport = () => {
        const {
          data,
          warnings
        } = importMermaid(importText.value);
        if (!data) {
          feedback.value = {
            type: "error",
            message: warnings[0] || "Could not parse mindmap."
          };
          return;
        }
        props.onImport(data);
        if (warnings.length > 0) {
          feedback.value = {
            type: "warning",
            message: warnings.slice(0, 3).join("; ")
          };
        } else {
          open.value = false;
        }
      };
      return <>
            <button type="button" class="vjs-mindmap-mermaid-btn" onClick={handleOpen}>
                Import / Export Mermaid
            </button>

            {open.value && <Teleport to="body">{<div class="vjs-mermaid-backdrop" onClick={() => open.value = false} onWheel={e => e.stopPropagation()}>
                    <div class="vjs-mermaid-modal" onClick={e => e.stopPropagation()}>
                        <div class="vjs-mermaid-header">
                            <h3>Mermaid Mindmap</h3>
                            <button type="button" class="vjs-mermaid-close" onClick={() => open.value = false} aria-label="Close">×</button>
                        </div>
                        <div class="vjs-mermaid-tabs">
                            <button type="button" class={`vjs-mermaid-tab ${tab.value === "export" ? "active" : ""}`} onClick={() => {
                  tab.value = "export";
                  feedback.value = null;
                }}>Export</button>
                            <button type="button" class={`vjs-mermaid-tab ${tab.value === "import" ? "active" : ""}`} onClick={() => {
                  tab.value = "import";
                  feedback.value = null;
                }}>Import</button>
                        </div>
                        {tab.value === "export" ? <div class="vjs-mermaid-body">
                                <textarea class="vjs-mermaid-code" readOnly value={exportedText.value} rows={16} />
                                {feedback.value && <div class={`vjs-mermaid-feedback ${feedback.value.type}`}>{feedback.value.message}</div>}
                                <div class="vjs-mermaid-actions">
                                    <button type="button" class="vjs-mermaid-btn" onClick={handleCopy}>{copied.value ? "Copied!" : "Copy Mermaid"}</button>
                                    <button type="button" class="vjs-mermaid-btn vjs-mermaid-btn-primary" onClick={handleDownload}>Download .mmd</button>
                                </div>
                            </div> : <div class="vjs-mermaid-body">
                                <textarea class="vjs-mermaid-code" value={importText.value} onInput={e => {
                  importText.value = e.target.value;
                  feedback.value = null;
                }} placeholder={"mindmap\n  root((Central Idea))\n    Branch A\n      Leaf 1\n    Branch B"} rows={16} />
                                {feedback.value && <div class={`vjs-mermaid-feedback ${feedback.value.type}`}>{feedback.value.message}</div>}
                                <div class="vjs-mermaid-actions">
                                    <input ref={fileInputRef} type="file" accept=".mmd,.mermaid,.txt" style={{
                    display: "none"
                  }} onChange={handleFileLoad} />
                                    <button type="button" class="vjs-mermaid-btn" onClick={() => fileInputRef.value?.click()}>Load .mmd File</button>
                                    <button type="button" class="vjs-mermaid-btn vjs-mermaid-btn-primary" onClick={handleImport}>Import to Canvas</button>
                                </div>
                            </div>}
                    </div>
                </div>}</Teleport>}
        </>;
    };
  }
});
export default MermaidModal;
