import { defineComponent, shallowRef, triggerRef } from 'vue';
import { InspectorComponent } from "@visuallyjs/browser-ui-vue";
import { PROPERTY_LABEL, PROPERTY_NOTES } from "./definitions";
const MindmapInspectorComponent = defineComponent({
  name: "MindmapInspectorComponent",
  inheritAttrs: false,
  props: [],
  setup() {
    const selection = shallowRef(null);
    function updateSelection(value) {
      selection.value = value;
      triggerRef(selection);
    }
    const renderSelection = current => <>
            <div class="vjs-mindmap-inspector vjs-node-inspector">
                <div class="vjs-mindmap-inspector-section">
                    <div>Label</div>
                    <input type="text" vjs-att={PROPERTY_LABEL} vjs-focus />
                </div>

                <div class="vjs-mindmap-inspector-section">
                    <div>Notes</div>
                    <textarea rows="10" vjs-att={PROPERTY_NOTES} />
                </div>

            </div>

        </>;
    return () => <InspectorComponent onUpdate:modelValue={updateSelection}>{() => selection.value != null ? renderSelection(selection.value) : null}</InspectorComponent>;
  }
});
export default MindmapInspectorComponent;
