import React from '../app/node_modules/react/index.js';
import{createRoot}from'../app/node_modules/react-dom/client.js';
import{useEquipment}from'../app/node_modules/event-driven-design-editor/dist/durable/use-equipment.js';
function Harness(){const[endpoint,setEndpoint]=React.useState('/runs/a');const api=useEquipment(endpoint,'csrf');globalThis.window.api=api;globalThis.window.changeEndpoint=setEndpoint;return React.createElement('pre',{},JSON.stringify({connection:api.connection,message:api.message,busy:api.busy,view:api.view,detail:api.detail}));}
createRoot(globalThis.document.getElementById('root')).render(React.createElement(Harness));
