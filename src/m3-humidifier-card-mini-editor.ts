import { LitElement,html,css,nothing } from "lit";
import { customElement,property,state } from "lit/decorators.js";
import type { HomeAssistant,LovelaceCardEditor,M3HumidifierCardMiniConfig } from "./types";
import { fireEvent,type SchemaEntry } from "./shared/editor-helpers";
@customElement("m3-humidifier-card-mini-editor")
export class M3HumidifierCardMiniEditor extends LitElement implements LovelaceCardEditor {
 @property({attribute:false}) public hass?:HomeAssistant;
 @state() private _config?:M3HumidifierCardMiniConfig;
 public setConfig(config:M3HumidifierCardMiniConfig):void{this._config=config;}
 private _schema():SchemaEntry[]{return [
  {name:"entity",required:true,selector:{entity:{domain:"humidifier"}}},
  {name:"name",selector:{text:{}}},{name:"icon",selector:{icon:{}}},
  {name:"fan_entity",selector:{entity:{domain:["fan","select","input_select"]}}},
  {name:"tank_entity",selector:{entity:{domain:["sensor","binary_sensor"]}}},
  {name:"humidity_step",selector:{number:{min:1,max:10,step:1,mode:"box"}}},
  {name:"min_humidity",selector:{number:{min:0,max:100,step:1,mode:"box"}}},
  {name:"max_humidity",selector:{number:{min:0,max:100,step:1,mode:"box"}}},
  {name:"glass_background",selector:{boolean:{}}},{name:"active_fill",selector:{boolean:{}}},
  {name:"accent_color",selector:{text:{}}},{name:"text_color",selector:{text:{}}},
  {name:"secondary_text_color",selector:{text:{}}},{name:"card_background",selector:{text:{}}},
  {name:"radius",selector:{number:{min:0,max:64,step:1,mode:"box"}}},
  {name:"animation",selector:{select:{mode:"dropdown",options:[{value:"auto",label:"Automatic"},{value:"on",label:"On"},{value:"off",label:"Off"}]}}}
 ];}
 protected render(){const config=this._config;if(!this.hass||!config)return nothing;return html`<ha-form .hass=${this.hass} .data=${config} .schema=${this._schema()} .computeLabel=${(s:SchemaEntry)=>s.name.replace(/_/g," ").replace(/^./,c=>c.toUpperCase())} @value-changed=${(e:CustomEvent)=>{this._config={...config,...e.detail.value};fireEvent(this,"config-changed",{config:this._config});}}></ha-form>`;}
 static styles=css`:host{display:block}ha-form{display:block}`;
}
declare global{interface HTMLElementTagNameMap{"m3-humidifier-card-mini-editor":M3HumidifierCardMiniEditor;}}
