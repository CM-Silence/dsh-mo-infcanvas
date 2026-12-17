// An SVG clip still rasterizes very tall curves in Chromium. Subdivide the
// actual cubic instead. End caps from omitted sections stay in the overscan
// area. Drawing and hit testing share the exact same path.
export function wirePath(clip) {
  let path='',endX,endY;
  function start(x,y) {
    if(x!==endX || y!==endY) path+='M'+x+','+y;
  }
  function cubic(x,y,u,v,s,t,a,b,depth=0) {
    if(clip) {
      const left=Math.min(x,u,s,a),right=Math.max(x,u,s,a);
      const top=Math.min(y,v,t,b),bottom=Math.max(y,v,t,b);
      if(right<clip.left || left>clip.right || bottom<clip.top || top>clip.bottom) return;
      if(depth<20 && (right-left>clip.right-clip.left || bottom-top>clip.bottom-clip.top)) {
        // de Casteljau at t = 1/2, including reverse and non-monotone links.
        const i=(x+u)/2,j=(y+v)/2,k=(u+s)/2,l=(v+t)/2,m=(s+a)/2,n=(t+b)/2;
        const p=(i+k)/2,q=(j+l)/2,r=(k+m)/2,w=(l+n)/2;
        const cx=(p+r)/2,cy=(q+w)/2;
        cubic(x,y,i,j,p,q,cx,cy,depth+1);
        cubic(cx,cy,r,w,m,n,a,b,depth+1);
        return;
      }
    }
    start(x,y);
    path+=' C'+u+','+v+' '+s+','+t+' '+a+','+b;
    endX=a;
    endY=b;
  }
  function horizontal(x,y,to) {
    if(clip) {
      if(y<clip.top || y>clip.bottom || to<clip.left || x>clip.right) return;
      x=Math.max(x,clip.left);
      to=Math.min(to,clip.right);
    }
    start(x,y);
    path+=' H'+to;
    endX=to;
    endY=y;
  }
  return {cubic,horizontal,get path(){return path;}};
}
