// DSH may wrap the view with display:contents. Its zero-size slot isn't
// the viewport. Only the conversation's scroll container clips the board.
export function viewport(root) {
  const page = root.closest('[data-mi-view],.mi-page') || root.parentElement;
  return page?.clientWidth && page.clientHeight ? page : root;
}
export function visibleArea(root) {
  const box = root.getBoundingClientRect();
  const page = viewport(root);
  const clip = page.getBoundingClientRect();
  const left = Math.max(box.left, clip.left, 0);
  const top = Math.max(box.top, clip.top, 0);
  return {left:left-box.left, top:top-box.top,
    width:Math.min(box.right, clip.left+page.clientWidth, window.innerWidth)-left,
    height:Math.min(box.bottom, clip.top+page.clientHeight, window.innerHeight)-top};
}

// Work in screen pixels so reaching an edge feels the same at every zoom.
export function edgeVelocity(point,rect) {
  const axis=(p,start,length)=>{
    const band=Math.min(48,length/4);
    if(band<=0) return 0;
    const ratio=(p-start-length/2)/(length/2);
    const depth=1-(1-Math.abs(ratio))*length/(2*band);
    return Math.sign(ratio)*330*Math.max(0,Math.min(1,depth))**2;
  };
  return {x:axis(point.x,rect.left,rect.width),y:axis(point.y,rect.top,rect.height)};
}
