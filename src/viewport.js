import { heightOf, widthOf } from './layout.js';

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

// Quantize in world coordinates. Small pans move the existing DOM, while
// the extra cell on every side covers shadows, labels and the next pan.
export function viewportCells(view,size) {
  const step=2**Math.floor(Math.log2(256/view.z));
  const x=px=>Math.floor((px-view.x)/(step*view.z));
  const y=px=>Math.floor((px-view.y)/(step*view.z));
  return {left:(x(0)-1)*step,right:(x(size.width)+2)*step,top:(y(0)-1)*step,bottom:(y(size.height)+2)*step};
}
export function cardInView(box,node,index) {
  return !box || node.x<=box.right && node.x+widthOf(node)>=box.left &&
    node.y<=box.bottom && node.y+heightOf(node,index)>=box.top;
}
export function pointInView(box,point) {
  return !box || point.x>=box.left && point.x<=box.right && point.y>=box.top && point.y<=box.bottom;
}
