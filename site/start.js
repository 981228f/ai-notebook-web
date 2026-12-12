import {ideaTemplate} from "./template.js";
import {installApp,agentPrompt} from "./install.js";
const $=id=>document.getElementById(id);
const fields=[$("idea"),$("audience")];
const hint=$("status").textContent;
function render(){
  $("preview").textContent=ideaTemplate.replace(/{{(idea|audience)}}/g,(_,id)=>$(id).value.trim()||"{{"+id+"}}");
  $("status").textContent=hint;
}
for(const field of fields)field.addEventListener("input",render);
render();
$("copy").onclick=async()=>{
  const blank=fields.find(field=>!field.value.trim());
  if(blank){blank.focus();$("status").textContent="Fill in both fields before copying.";return}
  render();
  try{
    await navigator.clipboard.writeText($("preview").textContent);
    $("status").textContent="Copied. Paste the prompt into your AI chat.";
  }catch{
    $("details").open=true;
    $("status").textContent="Select and copy the text in the preview.";
  }
};
const notice=text=>{
  $("notice").hidden=false;
  $("notice").textContent=text;
};
$("agent").onclick=async()=>{
  $("manual").hidden=false;
  $("manual").textContent=agentPrompt;
  try{
    await navigator.clipboard.writeText(agentPrompt);
    notice("Copied. Paste this into your coding agent.");
  }catch{notice("Select the instructions below and send them to your coding agent.")}
};
$("install").onclick=async()=>{
  $("manual").hidden=true;
  notice(await installApp());
};
