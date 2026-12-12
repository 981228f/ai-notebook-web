// Only an explicit click can bring up a native install prompt.
let event;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();event=e});
window.addEventListener("appinstalled",()=>{event=null});
export const agentPrompt="Install AI Notebook for my user account using https://raw.githubusercontent.com/sailoroarthur/ai-notebook-web/main/INSTALL.md. Review the installer first. Keep my existing browser profile and notebook data intact. Don’t sign in, read entries or upload anything. Verify the shortcut and tell me how to open it.";
export async function installApp(){
  if(matchMedia("(display-mode: standalone)").matches||navigator.standalone)
    return "You’re already using AI Notebook as an installed app.";
  if(event){
    const prompt=event;
    event=null;
    try{
      await prompt.prompt();
      if((await prompt.userChoice).outcome==="accepted")return "Installation accepted. Look for AI Notebook in your apps.";
    }catch{/* Browsers can expire the event when the page loses focus. */}
  }
  return "Open AI Notebook in your regular browser. In Chrome or Edge, use the browser menu and choose Install or Add to Home screen if available. On iPhone or iPad, open Safari, tap Share, then Add to Home Screen. You can also bookmark the app.";
}
