import * as T from 'three';
export function ground(scene,t,materials){
 for(let part of ['road','left','right']){
  let pos=[],idx=[],uv=[],attr=[],n=t.rows[0][part].length;
  for(let i=0;i<=t.N;i++){
   let r=t.row(i);
   r[part].forEach((p,j)=>{
    pos.push(p.x,p.y,p.z);uv.push(p.d,i*t.ds);
    attr.push(r.w,r.k);
    if(i<t.N&&j<n-1){
     let a=i*n+j,b=a+n;
     if(part==='left')idx.push(a,b,a+1,a+1,b,b+1);
     else idx.push(a,a+1,b,a+1,b+1,b);
    }
   })
  }
  let g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('course',new T.Float32BufferAttribute(attr,2));g.setIndex(idx);g.computeVertexNormals();
  let m=new T.Mesh(g,materials[part]);m.name=part;m.receiveShadow=true;scene.add(m);
 }
 const points=t.rows.map(r=>r.left.at(-1));
 const tris=T.ShapeUtils.triangulateShape(points.map(p=>new T.Vector2(p.x,p.z)),[]);
 const fill=new T.BufferGeometry();
 fill.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(p=>[p.x,p.y,p.z]),3));
 fill.setAttribute('uv',new T.Float32BufferAttribute(points.flatMap(p=>[p.x,p.z]),2));
 fill.setIndex(tris.flat().reverse());fill.computeVertexNormals();
 scene.add(new T.Mesh(fill,materials.inland??materials.left));
}
