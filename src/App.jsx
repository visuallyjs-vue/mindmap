import { defineComponent, shallowRef, onMounted } from 'vue';
import './mindmap.css';
import { BowtieLayout, registerParser, registerExporter, uuid, EVENT_GRAPH_CLEARED, CONNECTOR_TYPE_STRAIGHT, AnchorLocations, EVENT_CANVAS_CLICK, EVENT_UNDO, EVENT_REDO } from "@visuallyjs/browser-ui";
import { SurfaceProvider, SurfaceComponent, ControlsComponent, MiniviewComponent } from "@visuallyjs/browser-ui-vue";
import { CLASS_ADD_CHILD, CLASS_MINDMAP_DELETE, CLASS_MINDMAP_INFO, LEFT, RIGHT, SUBTOPIC, MAIN } from "./definitions";
import { MINDMAP_JSON, mindmapJsonExporter, mindmapJsonParser } from "./parser";
import Inspector from "./InspectorComponent";
import MermaidModal from "./MermaidModal";
const App = defineComponent({
  name: "App",
  inheritAttrs: false,
  props: ["url"],
  setup(props) {
    const initialized = shallowRef(false);
    const model = shallowRef(null);
    const diagramRef = shallowRef(null);
    const suppressClearDefault = shallowRef(false);
    registerParser(MINDMAP_JSON, mindmapJsonParser);
    registerExporter(MINDMAP_JSON, mindmapJsonExporter);

    // assign the model ref on load
    onMounted(() => {
      if (!initialized.value) {
        initialized.value = true;
        const diagram = diagramRef.value.surface;
        model.value = diagram.model;
        model.value.bind(EVENT_UNDO, relayout);
        model.value.bind(EVENT_REDO, relayout);

        // bind to graph cleared event and add a new main node, then center it.
        // the Mindmap always has a center node.
        model.value.bind(EVENT_GRAPH_CLEARED, () => {
          if (suppressClearDefault.value) return;
          model.value.addNode({
            id: uuid(),
            type: MAIN,
            left: [],
            right: [],
            label: "Main"
          });
          diagram.zoomToFit();
        });
        model.value.load({
          url: props.url,
          type: MINDMAP_JSON
        });
      }
    });
    function addChild(vertex, direction) {
      // for edges from the main node, we attach them to a port on the node, because the main node can
      // have `left` and `right` edges. For subtopic nodes we attach directly to the node. So this code tests
      // for a matching port and uses it as the source if found, otherwise it uses the source node.
      const source = vertex;
      const payload = {
        id: uuid(),
        parentId: vertex.id,
        label: "New subtopic",
        children: [],
        type: SUBTOPIC,
        direction
      };
      model.value.transaction(() => {
        const node = model.value.addNode(payload);
        model.value.addEdge({
          source,
          target: node
        });
      });
    }
    function deleteVertex(vertex) {
      // select the node that was clicked and all of its descendants (we get a Selection object back)
      const nodeAndDescendants = model.value.selectDescendants(vertex, true);
      // inside a transaction, remove everything in that selection from the model (including edges to each of the nodes).
      // we do this inside a transaction so we can undo the whole operation as one unit.
      model.value.transaction(() => {
        model.value.remove(nodeAndDescendants);
      });
      relayout();
    }
    function relayout() {
      requestAnimationFrame(() => {
        diagramRef.value?.surface?.relayout();
      });
    }
    function showInfo(vertex) {
      model.value.setSelection(vertex);
    }
    return () => {
      const view = {
        nodeTypes: {
          main: {
            component: {
              inheritAttrs: false,
              setup(ctx) {
                return () => <div class="vjs-mindmap-main vjs-mindmap-vertex">
                    <div class="vjs-mindmap-title">{ctx.data.label}</div>
                    <div class="vjs-mindmap-notes">{ctx.data.notes}</div>
                    <div class={CLASS_MINDMAP_INFO} onClick={() => showInfo(ctx.obj)} />
                    <div class={CLASS_ADD_CHILD} data-direction={LEFT} onClick={() => addChild(ctx.obj, LEFT)} />
                    <div class={CLASS_ADD_CHILD} data-direction={RIGHT} onClick={() => addChild(ctx.obj, RIGHT)} />
                </div>;
              }
            }
          },
          subtopic: {
            component: {
              inheritAttrs: false,
              setup(ctx) {
                return () => <div class="vjs-mindmap-subtopic vjs-mindmap-vertex">
                    <div class="vjs-mindmap-title">{ctx.data.label}</div>
                    <div class="vjs-mindmap-notes">{ctx.data.notes}</div>
                    <div class={CLASS_MINDMAP_INFO} onClick={() => showInfo(ctx.obj)} />
                    <div class={CLASS_ADD_CHILD} data-direction={ctx.data.direction} onClick={() => addChild(ctx.obj, ctx.data.direction)} />
                    <div class={CLASS_MINDMAP_DELETE} onClick={() => deleteVertex(ctx.obj)} />
                </div>;
              }
            }
          }
        }
      };
      const options = {
        // in this app, elements are not draggable; they are fixed by the layout.

        // after load, zoom the display so all nodes are visible.
        zoomToFit: true,
        // Run a relayout whenever a new edge is established, which happens programmatically when the user adds a new subtopic.
        relayoutOnEdgeConnect: true,
        // for the purposes of testing. Without this the right mouse button is disabled by default.
        consumeRightClick: false,
        // Use a bowtie layout.
        layout: {
          type: BowtieLayout.type,
          options: {
            getRootNode: ds => ds.getNodes().filter(d => d.data.type === MAIN)[0],
            getUpstream: (ds, v) => v.getAllEdges().filter(e => e.target.data.direction === LEFT).map(e => e.target),
            getDownstream: (ds, v) => v.getAllEdges().filter(e => e.target.data.direction === RIGHT).map(e => e.target)
          }
        },
        edges: {
          connector: {
            type: CONNECTOR_TYPE_STRAIGHT,
            options: {
              stub: 20
            }
          },
          anchor: [AnchorLocations.Left, AnchorLocations.Right]
        },
        events: {
          [EVENT_CANVAS_CLICK]: () => model.value.clearSelection()
        },
        vertices: {
          draggable: false
        }
      };
      return <>
        <div class="vjs-mindmap">
            <SurfaceProvider>{() => <>

            <div class="vjs-mindmap-canvas">
                <SurfaceComponent options={{
                  ...options,
                  vertices: {
                    ...options.vertices,
                    ...view
                  }
                }} ref={diagramRef} />
                <ControlsComponent />
                <MiniviewComponent />
            </div>
            <div class="vjs-mindmap-rhs">

                <div class="description">
                    <h3>Mindmap Builder</h3>
                    <ul>
                        <li>Click the note icon in the upper left to inspect/edit a node.</li>
                        <li>Click the X button to delete a node</li>
                        <li>Click the + button to add a new subtopic. Subtopics can be added to the left or right of the
                            main node.
                        </li>
                    </ul>
                    <MermaidModal onExport={() => model.value?.exportData({
                    type: MINDMAP_JSON
                  })} onImport={data => {
                    if (!model.value) return;
                    suppressClearDefault.value = true;
                    model.value.clear();
                    suppressClearDefault.value = false;
                    model.value.load({
                      data,
                      type: MINDMAP_JSON
                    });
                    relayout();
                    setTimeout(() => diagramRef.value?.surface?.zoomToFit(), 0);
                  }} />
                </div>

                <hr />

                <Inspector />

            </div>
            </>}</SurfaceProvider>

        </div>
    </>;
    };
  }
});
export default App;
