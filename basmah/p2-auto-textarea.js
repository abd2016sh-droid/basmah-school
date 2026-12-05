(()=>{
 const selector='textarea:not([data-fixed-height])';
 function resize(field){if(!(field instanceof HTMLTextAreaElement)||field.matches('[data-fixed-height]'))return;field.style.height='auto';field.style.height=Math.max(field.scrollHeight,parseFloat(getComputedStyle(field).minHeight)||0)+'px'}
 function scan(root){if(root instanceof HTMLTextAreaElement)resize(root);root.querySelectorAll?.(selector).forEach(resize)}
 window.p2AutoResizeTextarea=resize;
 document.addEventListener('input',event=>{if(event.target instanceof HTMLTextAreaElement)resize(event.target)},true);
 document.addEventListener('change',event=>{if(event.target instanceof HTMLTextAreaElement)resize(event.target)},true);
 const start=()=>{scan(document);new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(node=>{if(node.nodeType===Node.ELEMENT_NODE)scan(node)}))).observe(document.body,{childList:true,subtree:true})};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
