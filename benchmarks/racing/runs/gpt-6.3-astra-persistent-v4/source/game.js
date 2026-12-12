/**
 * @license
 * Copyright 2010-2025 Three.js Authors
 * SPDX-License-Identifier: MIT
 */var Qh=0,hc=1,tu=2;var uc=1,oa=2,kn=3,ii=0,De=1,ce=2,ai=0,Fi=1,Ti=2,fc=3,dc=4,eu=5,yi=100,nu=101,iu=102,su=103,ru=104,ou=200,au=201,lu=202,cu=203,Ro=204,Io=205,hu=206,uu=207,fu=208,du=209,pu=210,mu=211,gu=212,xu=213,_u=214,aa=0,la=1,ca=2,Oi=3,ha=4,ua=5,fa=6,da=7,pc=0,vu=1,yu=2,li=0,Mu=1,bu=2,Su=3,pa=4,wu=5,Tu=6,Au=7;var mc=300,qi=301,Yi=302,Cs=303,ma=304,Fr=306,Bi=1e3,On=1001,Po=1002,sn=1003,Eu=1004;var Or=1005;var we=1006,ga=1007;var ci=1008;var Dn=1009,gc=1010,xc=1011,Rs=1012,xa=1013,Vn=1014,je=1015,qe=1016,_a=1017,va=1018,Is=1020,_c=35902,vc=35899,yc=1021,Mc=1022,Sn=1023,vs=1026,Ps=1027,ya=1028,Ma=1029,bc=1030,ba=1031;var Sa=1033,Br=33776,zr=33777,kr=33778,Vr=33779,wa=35840,Ta=35841,Aa=35842,Ea=35843,Ca=36196,Ra=37492,Ia=37496,Pa=37808,La=37809,Da=37810,Ua=37811,Na=37812,Fa=37813,Oa=37814,Ba=37815,za=37816,ka=37817,Va=37818,Ha=37819,Ga=37820,Wa=37821,Xa=36492,qa=36494,Ya=36495,Za=36283,$a=36284,Ja=36285,Ka=36286;var or=2300,Lo=2301,Co=2302,Ql=2400,tc=2401,ec=2402;var Cu=3200,Ru=3201;var Sc=0,Iu=1,hi="",Pe="srgb",si="srgb-linear",ar="linear",oe="srgb";var Ni=7680;var nc=519,Pu=512,Lu=513,Du=514,wc=515,Uu=516,Nu=517,Fu=518,Ou=519,ic=35044;var Tc="300 es",Rn=2e3,lr=2001;var ri=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){let n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){let n=this._listeners;if(n===void 0)return;let s=n[t];if(s!==void 0){let r=s.indexOf(e);r!==-1&&s.splice(r,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let n=e[t.type];if(n!==void 0){t.target=this;let s=n.slice(0);for(let r=0,o=s.length;r<o;r++)s[r].call(this,t);t.target=null}}},Ge=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],Eh=1234567,nr=Math.PI/180,zi=180/Math.PI;function Ls(){let i=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(Ge[i&255]+Ge[i>>8&255]+Ge[i>>16&255]+Ge[i>>24&255]+"-"+Ge[t&255]+Ge[t>>8&255]+"-"+Ge[t>>16&15|64]+Ge[t>>24&255]+"-"+Ge[e&63|128]+Ge[e>>8&255]+"-"+Ge[e>>16&255]+Ge[e>>24&255]+Ge[n&255]+Ge[n>>8&255]+Ge[n>>16&255]+Ge[n>>24&255]).toLowerCase()}function Xt(i,t,e){return Math.max(t,Math.min(e,i))}function Ac(i,t){return(i%t+t)%t}function Dd(i,t,e,n,s){return n+(i-t)*(s-n)/(e-t)}function Ud(i,t,e){return i!==t?(e-i)/(t-i):0}function ir(i,t,e){return(1-e)*i+e*t}function Nd(i,t,e,n){return ir(i,t,1-Math.exp(-e*n))}function Fd(i,t=1){return t-Math.abs(Ac(i,t*2)-t)}function Od(i,t,e){return i<=t?0:i>=e?1:(i=(i-t)/(e-t),i*i*(3-2*i))}function Bd(i,t,e){return i<=t?0:i>=e?1:(i=(i-t)/(e-t),i*i*i*(i*(i*6-15)+10))}function zd(i,t){return i+Math.floor(Math.random()*(t-i+1))}function kd(i,t){return i+Math.random()*(t-i)}function Vd(i){return i*(.5-Math.random())}function Hd(i){i!==void 0&&(Eh=i);let t=Eh+=1831565813;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}function Gd(i){return i*nr}function Wd(i){return i*zi}function Xd(i){return(i&i-1)===0&&i!==0}function qd(i){return Math.pow(2,Math.ceil(Math.log(i)/Math.LN2))}function Yd(i){return Math.pow(2,Math.floor(Math.log(i)/Math.LN2))}function Zd(i,t,e,n,s){let r=Math.cos,o=Math.sin,a=r(e/2),l=o(e/2),c=r((t+n)/2),u=o((t+n)/2),h=r((t-n)/2),d=o((t-n)/2),f=r((n-t)/2),g=o((n-t)/2);switch(s){case"XYX":i.set(a*u,l*h,l*d,a*c);break;case"YZY":i.set(l*d,a*u,l*h,a*c);break;case"ZXZ":i.set(l*h,l*d,a*u,a*c);break;case"XZX":i.set(a*u,l*g,l*f,a*c);break;case"YXY":i.set(l*f,a*u,l*g,a*c);break;case"ZYZ":i.set(l*g,l*f,a*u,a*c);break;default:console.warn("THREE.MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+s)}}function gs(i,t){switch(t.constructor){case Float32Array:return i;case Uint32Array:return i/4294967295;case Uint16Array:return i/65535;case Uint8Array:return i/255;case Int32Array:return Math.max(i/2147483647,-1);case Int16Array:return Math.max(i/32767,-1);case Int8Array:return Math.max(i/127,-1);default:throw new Error("Invalid component type.")}}function Je(i,t){switch(t.constructor){case Float32Array:return i;case Uint32Array:return Math.round(i*4294967295);case Uint16Array:return Math.round(i*65535);case Uint8Array:return Math.round(i*255);case Int32Array:return Math.round(i*2147483647);case Int16Array:return Math.round(i*32767);case Int8Array:return Math.round(i*127);default:throw new Error("Invalid component type.")}}var Ec={DEG2RAD:nr,RAD2DEG:zi,generateUUID:Ls,clamp:Xt,euclideanModulo:Ac,mapLinear:Dd,inverseLerp:Ud,lerp:ir,damp:Nd,pingpong:Fd,smoothstep:Od,smootherstep:Bd,randInt:zd,randFloat:kd,randFloatSpread:Vd,seededRandom:Hd,degToRad:Gd,radToDeg:Wd,isPowerOfTwo:Xd,ceilPowerOfTwo:qd,floorPowerOfTwo:Yd,setQuaternionFromProperEuler:Zd,normalize:Je,denormalize:gs},mt=class i{constructor(t=0,e=0){i.prototype.isVector2=!0,this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,s=t.elements;return this.x=s[0]*e+s[3]*n+s[6],this.y=s[1]*e+s[4]*n+s[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Xt(this.x,t.x,e.x),this.y=Xt(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=Xt(this.x,t,e),this.y=Xt(this.y,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Xt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Xt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),s=Math.sin(e),r=this.x-t.x,o=this.y-t.y;return this.x=r*n-o*s+t.x,this.y=r*s+o*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},vn=class{constructor(t=0,e=0,n=0,s=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=s}static slerpFlat(t,e,n,s,r,o,a){let l=n[s+0],c=n[s+1],u=n[s+2],h=n[s+3],d=r[o+0],f=r[o+1],g=r[o+2],x=r[o+3];if(a===0){t[e+0]=l,t[e+1]=c,t[e+2]=u,t[e+3]=h;return}if(a===1){t[e+0]=d,t[e+1]=f,t[e+2]=g,t[e+3]=x;return}if(h!==x||l!==d||c!==f||u!==g){let m=1-a,p=l*d+c*f+u*g+h*x,y=p>=0?1:-1,M=1-p*p;if(M>Number.EPSILON){let S=Math.sqrt(M),v=Math.atan2(S,p*y);m=Math.sin(m*v)/S,a=Math.sin(a*v)/S}let _=a*y;if(l=l*m+d*_,c=c*m+f*_,u=u*m+g*_,h=h*m+x*_,m===1-a){let S=1/Math.sqrt(l*l+c*c+u*u+h*h);l*=S,c*=S,u*=S,h*=S}}t[e]=l,t[e+1]=c,t[e+2]=u,t[e+3]=h}static multiplyQuaternionsFlat(t,e,n,s,r,o){let a=n[s],l=n[s+1],c=n[s+2],u=n[s+3],h=r[o],d=r[o+1],f=r[o+2],g=r[o+3];return t[e]=a*g+u*h+l*f-c*d,t[e+1]=l*g+u*d+c*h-a*f,t[e+2]=c*g+u*f+a*d-l*h,t[e+3]=u*g-a*h-l*d-c*f,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,s){return this._x=t,this._y=e,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,s=t._y,r=t._z,o=t._order,a=Math.cos,l=Math.sin,c=a(n/2),u=a(s/2),h=a(r/2),d=l(n/2),f=l(s/2),g=l(r/2);switch(o){case"XYZ":this._x=d*u*h+c*f*g,this._y=c*f*h-d*u*g,this._z=c*u*g+d*f*h,this._w=c*u*h-d*f*g;break;case"YXZ":this._x=d*u*h+c*f*g,this._y=c*f*h-d*u*g,this._z=c*u*g-d*f*h,this._w=c*u*h+d*f*g;break;case"ZXY":this._x=d*u*h-c*f*g,this._y=c*f*h+d*u*g,this._z=c*u*g+d*f*h,this._w=c*u*h-d*f*g;break;case"ZYX":this._x=d*u*h-c*f*g,this._y=c*f*h+d*u*g,this._z=c*u*g-d*f*h,this._w=c*u*h+d*f*g;break;case"YZX":this._x=d*u*h+c*f*g,this._y=c*f*h+d*u*g,this._z=c*u*g-d*f*h,this._w=c*u*h-d*f*g;break;case"XZY":this._x=d*u*h-c*f*g,this._y=c*f*h-d*u*g,this._z=c*u*g+d*f*h,this._w=c*u*h+d*f*g;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+o)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,s=Math.sin(n);return this._x=t.x*s,this._y=t.y*s,this._z=t.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],s=e[4],r=e[8],o=e[1],a=e[5],l=e[9],c=e[2],u=e[6],h=e[10],d=n+a+h;if(d>0){let f=.5/Math.sqrt(d+1);this._w=.25/f,this._x=(u-l)*f,this._y=(r-c)*f,this._z=(o-s)*f}else if(n>a&&n>h){let f=2*Math.sqrt(1+n-a-h);this._w=(u-l)/f,this._x=.25*f,this._y=(s+o)/f,this._z=(r+c)/f}else if(a>h){let f=2*Math.sqrt(1+a-n-h);this._w=(r-c)/f,this._x=(s+o)/f,this._y=.25*f,this._z=(l+u)/f}else{let f=2*Math.sqrt(1+h-n-a);this._w=(o-s)/f,this._x=(r+c)/f,this._y=(l+u)/f,this._z=.25*f}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(Xt(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let s=Math.min(1,e/n);return this.slerp(t,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,s=t._y,r=t._z,o=t._w,a=e._x,l=e._y,c=e._z,u=e._w;return this._x=n*u+o*a+s*c-r*l,this._y=s*u+o*l+r*a-n*c,this._z=r*u+o*c+n*l-s*a,this._w=o*u-n*a-s*l-r*c,this._onChangeCallback(),this}slerp(t,e){if(e===0)return this;if(e===1)return this.copy(t);let n=this._x,s=this._y,r=this._z,o=this._w,a=o*t._w+n*t._x+s*t._y+r*t._z;if(a<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,a=-a):this.copy(t),a>=1)return this._w=o,this._x=n,this._y=s,this._z=r,this;let l=1-a*a;if(l<=Number.EPSILON){let f=1-e;return this._w=f*o+e*this._w,this._x=f*n+e*this._x,this._y=f*s+e*this._y,this._z=f*r+e*this._z,this.normalize(),this}let c=Math.sqrt(l),u=Math.atan2(c,a),h=Math.sin((1-e)*u)/c,d=Math.sin(e*u)/c;return this._w=o*h+this._w*d,this._x=n*h+this._x*d,this._y=s*h+this._y*d,this._z=r*h+this._z*d,this._onChangeCallback(),this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(t),s*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},U=class i{constructor(t=0,e=0,n=0){i.prototype.isVector3=!0,this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(Ch.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(Ch.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[3]*n+r[6]*s,this.y=r[1]*e+r[4]*n+r[7]*s,this.z=r[2]*e+r[5]*n+r[8]*s,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,s=this.z,r=t.elements,o=1/(r[3]*e+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*e+r[4]*n+r[8]*s+r[12])*o,this.y=(r[1]*e+r[5]*n+r[9]*s+r[13])*o,this.z=(r[2]*e+r[6]*n+r[10]*s+r[14])*o,this}applyQuaternion(t){let e=this.x,n=this.y,s=this.z,r=t.x,o=t.y,a=t.z,l=t.w,c=2*(o*s-a*n),u=2*(a*e-r*s),h=2*(r*n-o*e);return this.x=e+l*c+o*h-a*u,this.y=n+l*u+a*c-r*h,this.z=s+l*h+r*u-o*c,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*s,this.y=r[1]*e+r[5]*n+r[9]*s,this.z=r[2]*e+r[6]*n+r[10]*s,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Xt(this.x,t.x,e.x),this.y=Xt(this.y,t.y,e.y),this.z=Xt(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=Xt(this.x,t,e),this.y=Xt(this.y,t,e),this.z=Xt(this.z,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Xt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,s=t.y,r=t.z,o=e.x,a=e.y,l=e.z;return this.x=s*l-r*a,this.y=r*o-n*l,this.z=n*a-s*o,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return El.copy(this).projectOnVector(t),this.sub(El)}reflect(t){return this.sub(El.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Xt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,s=this.z-t.z;return e*e+n*n+s*s}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let s=Math.sin(e)*t;return this.x=s*Math.sin(n),this.y=Math.cos(e)*t,this.z=s*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),s=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=s,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},El=new U,Ch=new vn,Gt=class i{constructor(t,e,n,s,r,o,a,l,c){i.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,s,r,o,a,l,c)}set(t,e,n,s,r,o,a,l,c){let u=this.elements;return u[0]=t,u[1]=s,u[2]=a,u[3]=e,u[4]=r,u[5]=l,u[6]=n,u[7]=o,u[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,s=e.elements,r=this.elements,o=n[0],a=n[3],l=n[6],c=n[1],u=n[4],h=n[7],d=n[2],f=n[5],g=n[8],x=s[0],m=s[3],p=s[6],y=s[1],M=s[4],_=s[7],S=s[2],v=s[5],w=s[8];return r[0]=o*x+a*y+l*S,r[3]=o*m+a*M+l*v,r[6]=o*p+a*_+l*w,r[1]=c*x+u*y+h*S,r[4]=c*m+u*M+h*v,r[7]=c*p+u*_+h*w,r[2]=d*x+f*y+g*S,r[5]=d*m+f*M+g*v,r[8]=d*p+f*_+g*w,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],o=t[4],a=t[5],l=t[6],c=t[7],u=t[8];return e*o*u-e*a*c-n*r*u+n*a*l+s*r*c-s*o*l}invert(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],o=t[4],a=t[5],l=t[6],c=t[7],u=t[8],h=u*o-a*c,d=a*l-u*r,f=c*r-o*l,g=e*h+n*d+s*f;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);let x=1/g;return t[0]=h*x,t[1]=(s*c-u*n)*x,t[2]=(a*n-s*o)*x,t[3]=d*x,t[4]=(u*e-s*l)*x,t[5]=(s*r-a*e)*x,t[6]=f*x,t[7]=(n*l-c*e)*x,t[8]=(o*e-n*r)*x,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,s,r,o,a){let l=Math.cos(r),c=Math.sin(r);return this.set(n*l,n*c,-n*(l*o+c*a)+o+t,-s*c,s*l,-s*(-c*o+l*a)+a+e,0,0,1),this}scale(t,e){return this.premultiply(Cl.makeScale(t,e)),this}rotate(t){return this.premultiply(Cl.makeRotation(-t)),this}translate(t,e){return this.premultiply(Cl.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let s=0;s<9;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}},Cl=new Gt;function Cc(i){for(let t=i.length-1;t>=0;--t)if(i[t]>=65535)return!0;return!1}function ys(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function Bu(){let i=ys("canvas");return i.style.display="block",i}var Rh={};function Ms(i){i in Rh||(Rh[i]=!0,console.warn(i))}function zu(i,t,e){return new Promise(function(n,s){function r(){switch(i.clientWaitSync(t,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(r,e);break;default:n()}}setTimeout(r,e)})}var Ih=new Gt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Ph=new Gt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function $d(){let i={enabled:!0,workingColorSpace:si,spaces:{},convert:function(s,r,o){return this.enabled===!1||r===o||!r||!o||(this.spaces[r].transfer===oe&&(s.r=ni(s.r),s.g=ni(s.g),s.b=ni(s.b)),this.spaces[r].primaries!==this.spaces[o].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===oe&&(s.r=xs(s.r),s.g=xs(s.g),s.b=xs(s.b))),s},workingToColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},colorSpaceToWorking:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===hi?ar:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,o){return s.copy(this.spaces[r].toXYZ).multiply(this.spaces[o].fromXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace},fromWorkingColorSpace:function(s,r){return Ms("THREE.ColorManagement: .fromWorkingColorSpace() has been renamed to .workingToColorSpace()."),i.workingToColorSpace(s,r)},toWorkingColorSpace:function(s,r){return Ms("THREE.ColorManagement: .toWorkingColorSpace() has been renamed to .colorSpaceToWorking()."),i.colorSpaceToWorking(s,r)}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[si]:{primaries:t,whitePoint:n,transfer:ar,toXYZ:Ih,fromXYZ:Ph,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:Pe},outputColorSpaceConfig:{drawingBufferColorSpace:Pe}},[Pe]:{primaries:t,whitePoint:n,transfer:oe,toXYZ:Ih,fromXYZ:Ph,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:Pe}}}),i}var te=$d();function ni(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function xs(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}var ns,Do=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{ns===void 0&&(ns=ys("canvas")),ns.width=t.width,ns.height=t.height;let s=ns.getContext("2d");t instanceof ImageData?s.putImageData(t,0,0):s.drawImage(t,0,0,t.width,t.height),n=ns}return n.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=ys("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let s=n.getImageData(0,0,t.width,t.height),r=s.data;for(let o=0;o<r.length;o++)r[o]=ni(r[o]/255)*255;return n.putImageData(s,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(ni(e[n]/255)*255):e[n]=ni(e[n]);return{data:e,width:t.width,height:t.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},Jd=0,bs=class{constructor(t=null){this.isSource=!0,Object.defineProperty(this,"id",{value:Jd++}),this.uuid=Ls(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):e instanceof VideoFrame?t.set(e.displayHeight,e.displayWidth,0):e!==null?t.set(e.width,e.height,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let o=0,a=s.length;o<a;o++)s[o].isDataTexture?r.push(Rl(s[o].image)):r.push(Rl(s[o]))}else r=Rl(s);n.url=r}return e||(t.images[this.uuid]=n),n}};function Rl(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?Do.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}var Kd=0,Il=new U,Xe=class i extends ri{constructor(t=i.DEFAULT_IMAGE,e=i.DEFAULT_MAPPING,n=On,s=On,r=we,o=ci,a=Sn,l=Dn,c=i.DEFAULT_ANISOTROPY,u=hi){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Kd++}),this.uuid=Ls(),this.name="",this.source=new bs(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=o,this.anisotropy=c,this.format=a,this.internalFormat=null,this.type=l,this.offset=new mt(0,0),this.repeat=new mt(1,1),this.center=new mt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Gt,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0}get width(){return this.source.getSize(Il).x}get height(){return this.source.getSize(Il).y}get depth(){return this.source.getSize(Il).z}get image(){return this.source.data}set image(t=null){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let n=t[e];if(n===void 0){console.warn(`THREE.Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let s=this[e];if(s===void 0){console.warn(`THREE.Texture.setValues(): property '${e}' does not exist.`);continue}s&&n&&s.isVector2&&n.isVector2||s&&n&&s.isVector3&&n.isVector3||s&&n&&s.isMatrix3&&n.isMatrix3?s.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==mc)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case Bi:t.x=t.x-Math.floor(t.x);break;case On:t.x=t.x<0?0:1;break;case Po:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case Bi:t.y=t.y-Math.floor(t.y);break;case On:t.y=t.y<0?0:1;break;case Po:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};Xe.DEFAULT_IMAGE=null;Xe.DEFAULT_MAPPING=mc;Xe.DEFAULT_ANISOTROPY=1;var Kt=class i{constructor(t=0,e=0,n=0,s=1){i.prototype.isVector4=!0,this.x=t,this.y=e,this.z=n,this.w=s}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,s){return this.x=t,this.y=e,this.z=n,this.w=s,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,n=this.y,s=this.z,r=this.w,o=t.elements;return this.x=o[0]*e+o[4]*n+o[8]*s+o[12]*r,this.y=o[1]*e+o[5]*n+o[9]*s+o[13]*r,this.z=o[2]*e+o[6]*n+o[10]*s+o[14]*r,this.w=o[3]*e+o[7]*n+o[11]*s+o[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,n,s,r,l=t.elements,c=l[0],u=l[4],h=l[8],d=l[1],f=l[5],g=l[9],x=l[2],m=l[6],p=l[10];if(Math.abs(u-d)<.01&&Math.abs(h-x)<.01&&Math.abs(g-m)<.01){if(Math.abs(u+d)<.1&&Math.abs(h+x)<.1&&Math.abs(g+m)<.1&&Math.abs(c+f+p-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let M=(c+1)/2,_=(f+1)/2,S=(p+1)/2,v=(u+d)/4,w=(h+x)/4,A=(g+m)/4;return M>_&&M>S?M<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(M),s=v/n,r=w/n):_>S?_<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(_),n=v/s,r=A/s):S<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(S),n=w/r,s=A/r),this.set(n,s,r,e),this}let y=Math.sqrt((m-g)*(m-g)+(h-x)*(h-x)+(d-u)*(d-u));return Math.abs(y)<.001&&(y=1),this.x=(m-g)/y,this.y=(h-x)/y,this.z=(d-u)/y,this.w=Math.acos((c+f+p-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=Xt(this.x,t.x,e.x),this.y=Xt(this.y,t.y,e.y),this.z=Xt(this.z,t.z,e.z),this.w=Xt(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=Xt(this.x,t,e),this.y=Xt(this.y,t,e),this.z=Xt(this.z,t,e),this.w=Xt(this.w,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Xt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},Uo=class extends ri{constructor(t=1,e=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:we,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1},n),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=n.depth,this.scissor=new Kt(0,0,t,e),this.scissorTest=!1,this.viewport=new Kt(0,0,t,e);let s={width:t,height:e,depth:n.depth},r=new Xe(s);this.textures=[];let o=n.count;for(let a=0;a<o;a++)this.textures[a]=r.clone(),this.textures[a].isRenderTargetTexture=!0,this.textures[a].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview}_setTextureOptions(t={}){let e={minFilter:we,generateMipmaps:!1,flipY:!1,internalFormat:null};t.mapping!==void 0&&(e.mapping=t.mapping),t.wrapS!==void 0&&(e.wrapS=t.wrapS),t.wrapT!==void 0&&(e.wrapT=t.wrapT),t.wrapR!==void 0&&(e.wrapR=t.wrapR),t.magFilter!==void 0&&(e.magFilter=t.magFilter),t.minFilter!==void 0&&(e.minFilter=t.minFilter),t.format!==void 0&&(e.format=t.format),t.type!==void 0&&(e.type=t.type),t.anisotropy!==void 0&&(e.anisotropy=t.anisotropy),t.colorSpace!==void 0&&(e.colorSpace=t.colorSpace),t.flipY!==void 0&&(e.flipY=t.flipY),t.generateMipmaps!==void 0&&(e.generateMipmaps=t.generateMipmaps),t.internalFormat!==void 0&&(e.internalFormat=t.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(e)}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}set depthTexture(t){this._depthTexture!==null&&(this._depthTexture.renderTarget=null),t!==null&&(t.renderTarget=this),this._depthTexture=t}get depthTexture(){return this._depthTexture}setSize(t,e,n=1){if(this.width!==t||this.height!==e||this.depth!==n){this.width=t,this.height=e,this.depth=n;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=t,this.textures[s].image.height=e,this.textures[s].image.depth=n,this.textures[s].isArrayTexture=this.textures[s].image.depth>1;this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let e=0,n=t.textures.length;e<n;e++){this.textures[e]=t.textures[e].clone(),this.textures[e].isRenderTargetTexture=!0,this.textures[e].renderTarget=this;let s=Object.assign({},t.textures[e].image);this.textures[e].source=new bs(s)}return this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,t.depthTexture!==null&&(this.depthTexture=t.depthTexture.clone()),this.samples=t.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}},Ke=class extends Uo{constructor(t=1,e=1,n={}){super(t,e,n),this.isWebGLRenderTarget=!0}},cr=class extends Xe{constructor(t=null,e=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=sn,this.minFilter=sn,this.wrapR=On,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}};var No=class extends Xe{constructor(t=null,e=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=sn,this.minFilter=sn,this.wrapR=On,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var rn=class{constructor(t=new U(1/0,1/0,1/0),e=new U(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(An.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(An.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=An.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let n=t.geometry;if(n!==void 0){let r=n.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0)for(let o=0,a=r.count;o<a;o++)t.isMesh===!0?t.getVertexPosition(o,An):An.fromBufferAttribute(r,o),An.applyMatrix4(t.matrixWorld),this.expandByPoint(An);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),ro.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),ro.copy(n.boundingBox)),ro.applyMatrix4(t.matrixWorld),this.union(ro)}let s=t.children;for(let r=0,o=s.length;r<o;r++)this.expandByObject(s[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,An),An.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter($s),oo.subVectors(this.max,$s),is.subVectors(t.a,$s),ss.subVectors(t.b,$s),rs.subVectors(t.c,$s),di.subVectors(ss,is),pi.subVectors(rs,ss),Pi.subVectors(is,rs);let e=[0,-di.z,di.y,0,-pi.z,pi.y,0,-Pi.z,Pi.y,di.z,0,-di.x,pi.z,0,-pi.x,Pi.z,0,-Pi.x,-di.y,di.x,0,-pi.y,pi.x,0,-Pi.y,Pi.x,0];return!Pl(e,is,ss,rs,oo)||(e=[1,0,0,0,1,0,0,0,1],!Pl(e,is,ss,rs,oo))?!1:(ao.crossVectors(di,pi),e=[ao.x,ao.y,ao.z],Pl(e,is,ss,rs,oo))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,An).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(An).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:($n[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),$n[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),$n[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),$n[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),$n[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),$n[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),$n[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),$n[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints($n),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},$n=[new U,new U,new U,new U,new U,new U,new U,new U],An=new U,ro=new rn,is=new U,ss=new U,rs=new U,di=new U,pi=new U,Pi=new U,$s=new U,oo=new U,ao=new U,Li=new U;function Pl(i,t,e,n,s){for(let r=0,o=i.length-3;r<=o;r+=3){Li.fromArray(i,r);let a=s.x*Math.abs(Li.x)+s.y*Math.abs(Li.y)+s.z*Math.abs(Li.z),l=t.dot(Li),c=e.dot(Li),u=n.dot(Li);if(Math.max(-Math.max(l,c,u),Math.min(l,c,u))>a)return!1}return!0}var jd=new rn,Js=new U,Ll=new U,Pn=class{constructor(t=new U,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let n=this.center;e!==void 0?n.copy(e):jd.setFromPoints(t).getCenter(n);let s=0;for(let r=0,o=t.length;r<o;r++)s=Math.max(s,n.distanceToSquared(t[r]));return this.radius=Math.sqrt(s),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Js.subVectors(t,this.center);let e=Js.lengthSq();if(e>this.radius*this.radius){let n=Math.sqrt(e),s=(n-this.radius)*.5;this.center.addScaledVector(Js,s/n),this.radius+=s}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(Ll.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Js.copy(t.center).add(Ll)),this.expandByPoint(Js.copy(t.center).sub(Ll))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},Jn=new U,Dl=new U,lo=new U,mi=new U,Ul=new U,co=new U,Nl=new U,hr=class{constructor(t=new U,e=new U(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,Jn)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);let n=e.dot(this.direction);return n<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){let e=Jn.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(Jn.copy(this.origin).addScaledVector(this.direction,e),Jn.distanceToSquared(t))}distanceSqToSegment(t,e,n,s){Dl.copy(t).add(e).multiplyScalar(.5),lo.copy(e).sub(t).normalize(),mi.copy(this.origin).sub(Dl);let r=t.distanceTo(e)*.5,o=-this.direction.dot(lo),a=mi.dot(this.direction),l=-mi.dot(lo),c=mi.lengthSq(),u=Math.abs(1-o*o),h,d,f,g;if(u>0)if(h=o*l-a,d=o*a-l,g=r*u,h>=0)if(d>=-g)if(d<=g){let x=1/u;h*=x,d*=x,f=h*(h+o*d+2*a)+d*(o*h+d+2*l)+c}else d=r,h=Math.max(0,-(o*d+a)),f=-h*h+d*(d+2*l)+c;else d=-r,h=Math.max(0,-(o*d+a)),f=-h*h+d*(d+2*l)+c;else d<=-g?(h=Math.max(0,-(-o*r+a)),d=h>0?-r:Math.min(Math.max(-r,-l),r),f=-h*h+d*(d+2*l)+c):d<=g?(h=0,d=Math.min(Math.max(-r,-l),r),f=d*(d+2*l)+c):(h=Math.max(0,-(o*r+a)),d=h>0?r:Math.min(Math.max(-r,-l),r),f=-h*h+d*(d+2*l)+c);else d=o>0?-r:r,h=Math.max(0,-(o*d+a)),f=-h*h+d*(d+2*l)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,h),s&&s.copy(Dl).addScaledVector(lo,d),f}intersectSphere(t,e){Jn.subVectors(t.center,this.origin);let n=Jn.dot(this.direction),s=Jn.dot(Jn)-n*n,r=t.radius*t.radius;if(s>r)return null;let o=Math.sqrt(r-s),a=n-o,l=n+o;return l<0?null:a<0?this.at(l,e):this.at(a,e)}intersectsSphere(t){return t.radius<0?!1:this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){let e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(t.normal)+t.constant)/e;return n>=0?n:null}intersectPlane(t,e){let n=this.distanceToPlane(t);return n===null?null:this.at(n,e)}intersectsPlane(t){let e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let n,s,r,o,a,l,c=1/this.direction.x,u=1/this.direction.y,h=1/this.direction.z,d=this.origin;return c>=0?(n=(t.min.x-d.x)*c,s=(t.max.x-d.x)*c):(n=(t.max.x-d.x)*c,s=(t.min.x-d.x)*c),u>=0?(r=(t.min.y-d.y)*u,o=(t.max.y-d.y)*u):(r=(t.max.y-d.y)*u,o=(t.min.y-d.y)*u),n>o||r>s||((r>n||isNaN(n))&&(n=r),(o<s||isNaN(s))&&(s=o),h>=0?(a=(t.min.z-d.z)*h,l=(t.max.z-d.z)*h):(a=(t.max.z-d.z)*h,l=(t.min.z-d.z)*h),n>l||a>s)||((a>n||n!==n)&&(n=a),(l<s||s!==s)&&(s=l),s<0)?null:this.at(n>=0?n:s,e)}intersectsBox(t){return this.intersectBox(t,Jn)!==null}intersectTriangle(t,e,n,s,r){Ul.subVectors(e,t),co.subVectors(n,t),Nl.crossVectors(Ul,co);let o=this.direction.dot(Nl),a;if(o>0){if(s)return null;a=1}else if(o<0)a=-1,o=-o;else return null;mi.subVectors(this.origin,t);let l=a*this.direction.dot(co.crossVectors(mi,co));if(l<0)return null;let c=a*this.direction.dot(Ul.cross(mi));if(c<0||l+c>o)return null;let u=-a*mi.dot(Nl);return u<0?null:this.at(u/o,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},jt=class i{constructor(t,e,n,s,r,o,a,l,c,u,h,d,f,g,x,m){i.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,s,r,o,a,l,c,u,h,d,f,g,x,m)}set(t,e,n,s,r,o,a,l,c,u,h,d,f,g,x,m){let p=this.elements;return p[0]=t,p[4]=e,p[8]=n,p[12]=s,p[1]=r,p[5]=o,p[9]=a,p[13]=l,p[2]=c,p[6]=u,p[10]=h,p[14]=d,p[3]=f,p[7]=g,p[11]=x,p[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new i().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){let e=this.elements,n=t.elements,s=1/os.setFromMatrixColumn(t,0).length(),r=1/os.setFromMatrixColumn(t,1).length(),o=1/os.setFromMatrixColumn(t,2).length();return e[0]=n[0]*s,e[1]=n[1]*s,e[2]=n[2]*s,e[3]=0,e[4]=n[4]*r,e[5]=n[5]*r,e[6]=n[6]*r,e[7]=0,e[8]=n[8]*o,e[9]=n[9]*o,e[10]=n[10]*o,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,s=t.y,r=t.z,o=Math.cos(n),a=Math.sin(n),l=Math.cos(s),c=Math.sin(s),u=Math.cos(r),h=Math.sin(r);if(t.order==="XYZ"){let d=o*u,f=o*h,g=a*u,x=a*h;e[0]=l*u,e[4]=-l*h,e[8]=c,e[1]=f+g*c,e[5]=d-x*c,e[9]=-a*l,e[2]=x-d*c,e[6]=g+f*c,e[10]=o*l}else if(t.order==="YXZ"){let d=l*u,f=l*h,g=c*u,x=c*h;e[0]=d+x*a,e[4]=g*a-f,e[8]=o*c,e[1]=o*h,e[5]=o*u,e[9]=-a,e[2]=f*a-g,e[6]=x+d*a,e[10]=o*l}else if(t.order==="ZXY"){let d=l*u,f=l*h,g=c*u,x=c*h;e[0]=d-x*a,e[4]=-o*h,e[8]=g+f*a,e[1]=f+g*a,e[5]=o*u,e[9]=x-d*a,e[2]=-o*c,e[6]=a,e[10]=o*l}else if(t.order==="ZYX"){let d=o*u,f=o*h,g=a*u,x=a*h;e[0]=l*u,e[4]=g*c-f,e[8]=d*c+x,e[1]=l*h,e[5]=x*c+d,e[9]=f*c-g,e[2]=-c,e[6]=a*l,e[10]=o*l}else if(t.order==="YZX"){let d=o*l,f=o*c,g=a*l,x=a*c;e[0]=l*u,e[4]=x-d*h,e[8]=g*h+f,e[1]=h,e[5]=o*u,e[9]=-a*u,e[2]=-c*u,e[6]=f*h+g,e[10]=d-x*h}else if(t.order==="XZY"){let d=o*l,f=o*c,g=a*l,x=a*c;e[0]=l*u,e[4]=-h,e[8]=c*u,e[1]=d*h+x,e[5]=o*u,e[9]=f*h-g,e[2]=g*h-f,e[6]=a*u,e[10]=x*h+d}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(Qd,t,tp)}lookAt(t,e,n){let s=this.elements;return cn.subVectors(t,e),cn.lengthSq()===0&&(cn.z=1),cn.normalize(),gi.crossVectors(n,cn),gi.lengthSq()===0&&(Math.abs(n.z)===1?cn.x+=1e-4:cn.z+=1e-4,cn.normalize(),gi.crossVectors(n,cn)),gi.normalize(),ho.crossVectors(cn,gi),s[0]=gi.x,s[4]=ho.x,s[8]=cn.x,s[1]=gi.y,s[5]=ho.y,s[9]=cn.y,s[2]=gi.z,s[6]=ho.z,s[10]=cn.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,s=e.elements,r=this.elements,o=n[0],a=n[4],l=n[8],c=n[12],u=n[1],h=n[5],d=n[9],f=n[13],g=n[2],x=n[6],m=n[10],p=n[14],y=n[3],M=n[7],_=n[11],S=n[15],v=s[0],w=s[4],A=s[8],b=s[12],T=s[1],C=s[5],I=s[9],L=s[13],D=s[2],O=s[6],N=s[10],G=s[14],V=s[3],q=s[7],Z=s[11],it=s[15];return r[0]=o*v+a*T+l*D+c*V,r[4]=o*w+a*C+l*O+c*q,r[8]=o*A+a*I+l*N+c*Z,r[12]=o*b+a*L+l*G+c*it,r[1]=u*v+h*T+d*D+f*V,r[5]=u*w+h*C+d*O+f*q,r[9]=u*A+h*I+d*N+f*Z,r[13]=u*b+h*L+d*G+f*it,r[2]=g*v+x*T+m*D+p*V,r[6]=g*w+x*C+m*O+p*q,r[10]=g*A+x*I+m*N+p*Z,r[14]=g*b+x*L+m*G+p*it,r[3]=y*v+M*T+_*D+S*V,r[7]=y*w+M*C+_*O+S*q,r[11]=y*A+M*I+_*N+S*Z,r[15]=y*b+M*L+_*G+S*it,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],s=t[8],r=t[12],o=t[1],a=t[5],l=t[9],c=t[13],u=t[2],h=t[6],d=t[10],f=t[14],g=t[3],x=t[7],m=t[11],p=t[15];return g*(+r*l*h-s*c*h-r*a*d+n*c*d+s*a*f-n*l*f)+x*(+e*l*f-e*c*d+r*o*d-s*o*f+s*c*u-r*l*u)+m*(+e*c*h-e*a*f-r*o*h+n*o*f+r*a*u-n*c*u)+p*(-s*a*u-e*l*h+e*a*d+s*o*h-n*o*d+n*l*u)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let s=this.elements;return t.isVector3?(s[12]=t.x,s[13]=t.y,s[14]=t.z):(s[12]=t,s[13]=e,s[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],o=t[4],a=t[5],l=t[6],c=t[7],u=t[8],h=t[9],d=t[10],f=t[11],g=t[12],x=t[13],m=t[14],p=t[15],y=h*m*c-x*d*c+x*l*f-a*m*f-h*l*p+a*d*p,M=g*d*c-u*m*c-g*l*f+o*m*f+u*l*p-o*d*p,_=u*x*c-g*h*c+g*a*f-o*x*f-u*a*p+o*h*p,S=g*h*l-u*x*l-g*a*d+o*x*d+u*a*m-o*h*m,v=e*y+n*M+s*_+r*S;if(v===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let w=1/v;return t[0]=y*w,t[1]=(x*d*r-h*m*r-x*s*f+n*m*f+h*s*p-n*d*p)*w,t[2]=(a*m*r-x*l*r+x*s*c-n*m*c-a*s*p+n*l*p)*w,t[3]=(h*l*r-a*d*r-h*s*c+n*d*c+a*s*f-n*l*f)*w,t[4]=M*w,t[5]=(u*m*r-g*d*r+g*s*f-e*m*f-u*s*p+e*d*p)*w,t[6]=(g*l*r-o*m*r-g*s*c+e*m*c+o*s*p-e*l*p)*w,t[7]=(o*d*r-u*l*r+u*s*c-e*d*c-o*s*f+e*l*f)*w,t[8]=_*w,t[9]=(g*h*r-u*x*r-g*n*f+e*x*f+u*n*p-e*h*p)*w,t[10]=(o*x*r-g*a*r+g*n*c-e*x*c-o*n*p+e*a*p)*w,t[11]=(u*a*r-o*h*r-u*n*c+e*h*c+o*n*f-e*a*f)*w,t[12]=S*w,t[13]=(u*x*s-g*h*s+g*n*d-e*x*d-u*n*m+e*h*m)*w,t[14]=(g*a*s-o*x*s-g*n*l+e*x*l+o*n*m-e*a*m)*w,t[15]=(o*h*s-u*a*s+u*n*l-e*h*l-o*n*d+e*a*d)*w,this}scale(t){let e=this.elements,n=t.x,s=t.y,r=t.z;return e[0]*=n,e[4]*=s,e[8]*=r,e[1]*=n,e[5]*=s,e[9]*=r,e[2]*=n,e[6]*=s,e[10]*=r,e[3]*=n,e[7]*=s,e[11]*=r,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],s=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,s))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),s=Math.sin(e),r=1-n,o=t.x,a=t.y,l=t.z,c=r*o,u=r*a;return this.set(c*o+n,c*a-s*l,c*l+s*a,0,c*a+s*l,u*a+n,u*l-s*o,0,c*l-s*a,u*l+s*o,r*l*l+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,s,r,o){return this.set(1,n,r,0,t,1,o,0,e,s,1,0,0,0,0,1),this}compose(t,e,n){let s=this.elements,r=e._x,o=e._y,a=e._z,l=e._w,c=r+r,u=o+o,h=a+a,d=r*c,f=r*u,g=r*h,x=o*u,m=o*h,p=a*h,y=l*c,M=l*u,_=l*h,S=n.x,v=n.y,w=n.z;return s[0]=(1-(x+p))*S,s[1]=(f+_)*S,s[2]=(g-M)*S,s[3]=0,s[4]=(f-_)*v,s[5]=(1-(d+p))*v,s[6]=(m+y)*v,s[7]=0,s[8]=(g+M)*w,s[9]=(m-y)*w,s[10]=(1-(d+x))*w,s[11]=0,s[12]=t.x,s[13]=t.y,s[14]=t.z,s[15]=1,this}decompose(t,e,n){let s=this.elements,r=os.set(s[0],s[1],s[2]).length(),o=os.set(s[4],s[5],s[6]).length(),a=os.set(s[8],s[9],s[10]).length();this.determinant()<0&&(r=-r),t.x=s[12],t.y=s[13],t.z=s[14],En.copy(this);let c=1/r,u=1/o,h=1/a;return En.elements[0]*=c,En.elements[1]*=c,En.elements[2]*=c,En.elements[4]*=u,En.elements[5]*=u,En.elements[6]*=u,En.elements[8]*=h,En.elements[9]*=h,En.elements[10]*=h,e.setFromRotationMatrix(En),n.x=r,n.y=o,n.z=a,this}makePerspective(t,e,n,s,r,o,a=Rn,l=!1){let c=this.elements,u=2*r/(e-t),h=2*r/(n-s),d=(e+t)/(e-t),f=(n+s)/(n-s),g,x;if(l)g=r/(o-r),x=o*r/(o-r);else if(a===Rn)g=-(o+r)/(o-r),x=-2*o*r/(o-r);else if(a===lr)g=-o/(o-r),x=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return c[0]=u,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=h,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=g,c[14]=x,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(t,e,n,s,r,o,a=Rn,l=!1){let c=this.elements,u=2/(e-t),h=2/(n-s),d=-(e+t)/(e-t),f=-(n+s)/(n-s),g,x;if(l)g=1/(o-r),x=o/(o-r);else if(a===Rn)g=-2/(o-r),x=-(o+r)/(o-r);else if(a===lr)g=-1/(o-r),x=-r/(o-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return c[0]=u,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=h,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=g,c[14]=x,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let s=0;s<16;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}},os=new U,En=new jt,Qd=new U(0,0,0),tp=new U(1,1,1),gi=new U,ho=new U,cn=new U,Lh=new jt,Dh=new vn,un=class i{constructor(t=0,e=0,n=0,s=i.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=s}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,s=this._order){return this._x=t,this._y=e,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let s=t.elements,r=s[0],o=s[4],a=s[8],l=s[1],c=s[5],u=s[9],h=s[2],d=s[6],f=s[10];switch(e){case"XYZ":this._y=Math.asin(Xt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-u,f),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(d,c),this._z=0);break;case"YXZ":this._x=Math.asin(-Xt(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(a,f),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-h,r),this._z=0);break;case"ZXY":this._x=Math.asin(Xt(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-h,f),this._z=Math.atan2(-o,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-Xt(h,-1,1)),Math.abs(h)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-o,c));break;case"YZX":this._z=Math.asin(Xt(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-u,c),this._y=Math.atan2(-h,r)):(this._x=0,this._y=Math.atan2(a,f));break;case"XZY":this._z=Math.asin(-Xt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-u,f),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return Lh.makeRotationFromQuaternion(t),this.setFromRotationMatrix(Lh,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return Dh.setFromEuler(this),this.setFromQuaternion(Dh,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};un.DEFAULT_ORDER="XYZ";var ur=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},ep=0,Uh=new U,as=new vn,Kn=new jt,uo=new U,Ks=new U,np=new U,ip=new vn,Nh=new U(1,0,0),Fh=new U(0,1,0),Oh=new U(0,0,1),Bh={type:"added"},sp={type:"removed"},ls={type:"childadded",child:null},Fl={type:"childremoved",child:null},Le=class i extends ri{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:ep++}),this.uuid=Ls(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=i.DEFAULT_UP.clone();let t=new U,e=new un,n=new vn,s=new U(1,1,1);function r(){n.setFromEuler(e,!1)}function o(){e.setFromQuaternion(n,void 0,!1)}e._onChange(r),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new jt},normalMatrix:{value:new Gt}}),this.matrix=new jt,this.matrixWorld=new jt,this.matrixAutoUpdate=i.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=i.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new ur,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return as.setFromAxisAngle(t,e),this.quaternion.multiply(as),this}rotateOnWorldAxis(t,e){return as.setFromAxisAngle(t,e),this.quaternion.premultiply(as),this}rotateX(t){return this.rotateOnAxis(Nh,t)}rotateY(t){return this.rotateOnAxis(Fh,t)}rotateZ(t){return this.rotateOnAxis(Oh,t)}translateOnAxis(t,e){return Uh.copy(t).applyQuaternion(this.quaternion),this.position.add(Uh.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(Nh,t)}translateY(t){return this.translateOnAxis(Fh,t)}translateZ(t){return this.translateOnAxis(Oh,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(Kn.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?uo.copy(t):uo.set(t,e,n);let s=this.parent;this.updateWorldMatrix(!0,!1),Ks.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Kn.lookAt(Ks,uo,this.up):Kn.lookAt(uo,Ks,this.up),this.quaternion.setFromRotationMatrix(Kn),s&&(Kn.extractRotation(s.matrixWorld),as.setFromRotationMatrix(Kn),this.quaternion.premultiply(as.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(Bh),ls.child=t,this.dispatchEvent(ls),ls.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(sp),Fl.child=t,this.dispatchEvent(Fl),Fl.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),Kn.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),Kn.multiply(t.parent.matrixWorld)),t.applyMatrix4(Kn),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(Bh),ls.child=t,this.dispatchEvent(ls),ls.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,s=this.children.length;n<s;n++){let o=this.children[n].getObjectByProperty(t,e);if(o!==void 0)return o}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ks,t,np),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ks,ip,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}traverse(t){t(this);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e){let n=this.parent;if(t===!0&&n!==null&&n.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),e===!0){let s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].updateWorldMatrix(!1,!0)}}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,this.name!==""&&(s.name=this.name),this.castShadow===!0&&(s.castShadow=!0),this.receiveShadow===!0&&(s.receiveShadow=!0),this.visible===!1&&(s.visible=!1),this.frustumCulled===!1&&(s.frustumCulled=!1),this.renderOrder!==0&&(s.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(s.matrixAutoUpdate=!1),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(a=>({...a,boundingBox:a.boundingBox?a.boundingBox.toJSON():void 0,boundingSphere:a.boundingSphere?a.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(a=>({...a})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(t),s.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function r(a,l){return a[l.uuid]===void 0&&(a[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(t.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let l=a.shapes;if(Array.isArray(l))for(let c=0,u=l.length;c<u;c++){let h=l[c];r(t.shapes,h)}else r(t.shapes,l)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let l=0,c=this.material.length;l<c;l++)a.push(r(t.materials,this.material[l]));s.material=a}else s.material=r(t.materials,this.material);if(this.children.length>0){s.children=[];for(let a=0;a<this.children.length;a++)s.children.push(this.children[a].toJSON(t).object)}if(this.animations.length>0){s.animations=[];for(let a=0;a<this.animations.length;a++){let l=this.animations[a];s.animations.push(r(t.animations,l))}}if(e){let a=o(t.geometries),l=o(t.materials),c=o(t.textures),u=o(t.images),h=o(t.shapes),d=o(t.skeletons),f=o(t.animations),g=o(t.nodes);a.length>0&&(n.geometries=a),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),u.length>0&&(n.images=u),h.length>0&&(n.shapes=h),d.length>0&&(n.skeletons=d),f.length>0&&(n.animations=f),g.length>0&&(n.nodes=g)}return n.object=s,n;function o(a){let l=[];for(let c in a){let u=a[c];delete u.metadata,l.push(u)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let s=t.children[n];this.add(s.clone())}return this}};Le.DEFAULT_UP=new U(0,1,0);Le.DEFAULT_MATRIX_AUTO_UPDATE=!0;Le.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Cn=new U,jn=new U,Ol=new U,Qn=new U,cs=new U,hs=new U,zh=new U,Bl=new U,zl=new U,kl=new U,Vl=new Kt,Hl=new Kt,Gl=new Kt,vi=class i{constructor(t=new U,e=new U,n=new U){this.a=t,this.b=e,this.c=n}static getNormal(t,e,n,s){s.subVectors(n,e),Cn.subVectors(t,e),s.cross(Cn);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(t,e,n,s,r){Cn.subVectors(s,e),jn.subVectors(n,e),Ol.subVectors(t,e);let o=Cn.dot(Cn),a=Cn.dot(jn),l=Cn.dot(Ol),c=jn.dot(jn),u=jn.dot(Ol),h=o*c-a*a;if(h===0)return r.set(0,0,0),null;let d=1/h,f=(c*l-a*u)*d,g=(o*u-a*l)*d;return r.set(1-f-g,g,f)}static containsPoint(t,e,n,s){return this.getBarycoord(t,e,n,s,Qn)===null?!1:Qn.x>=0&&Qn.y>=0&&Qn.x+Qn.y<=1}static getInterpolation(t,e,n,s,r,o,a,l){return this.getBarycoord(t,e,n,s,Qn)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,Qn.x),l.addScaledVector(o,Qn.y),l.addScaledVector(a,Qn.z),l)}static getInterpolatedAttribute(t,e,n,s,r,o){return Vl.setScalar(0),Hl.setScalar(0),Gl.setScalar(0),Vl.fromBufferAttribute(t,e),Hl.fromBufferAttribute(t,n),Gl.fromBufferAttribute(t,s),o.setScalar(0),o.addScaledVector(Vl,r.x),o.addScaledVector(Hl,r.y),o.addScaledVector(Gl,r.z),o}static isFrontFacing(t,e,n,s){return Cn.subVectors(n,e),jn.subVectors(t,e),Cn.cross(jn).dot(s)<0}set(t,e,n){return this.a.copy(t),this.b.copy(e),this.c.copy(n),this}setFromPointsAndIndices(t,e,n,s){return this.a.copy(t[e]),this.b.copy(t[n]),this.c.copy(t[s]),this}setFromAttributeAndIndices(t,e,n,s){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,n),this.c.fromBufferAttribute(t,s),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return Cn.subVectors(this.c,this.b),jn.subVectors(this.a,this.b),Cn.cross(jn).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return i.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return i.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,n,s,r){return i.getInterpolation(t,this.a,this.b,this.c,e,n,s,r)}containsPoint(t){return i.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return i.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let n=this.a,s=this.b,r=this.c,o,a;cs.subVectors(s,n),hs.subVectors(r,n),Bl.subVectors(t,n);let l=cs.dot(Bl),c=hs.dot(Bl);if(l<=0&&c<=0)return e.copy(n);zl.subVectors(t,s);let u=cs.dot(zl),h=hs.dot(zl);if(u>=0&&h<=u)return e.copy(s);let d=l*h-u*c;if(d<=0&&l>=0&&u<=0)return o=l/(l-u),e.copy(n).addScaledVector(cs,o);kl.subVectors(t,r);let f=cs.dot(kl),g=hs.dot(kl);if(g>=0&&f<=g)return e.copy(r);let x=f*c-l*g;if(x<=0&&c>=0&&g<=0)return a=c/(c-g),e.copy(n).addScaledVector(hs,a);let m=u*g-f*h;if(m<=0&&h-u>=0&&f-g>=0)return zh.subVectors(r,s),a=(h-u)/(h-u+(f-g)),e.copy(s).addScaledVector(zh,a);let p=1/(m+x+d);return o=x*p,a=d*p,e.copy(n).addScaledVector(cs,o).addScaledVector(hs,a)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},ku={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},xi={h:0,s:0,l:0},fo={h:0,s:0,l:0};function Wl(i,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?i+(t-i)*6*e:e<1/2?t:e<2/3?i+(t-i)*6*(2/3-e):i}var Ft=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let s=t;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=Pe){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,te.colorSpaceToWorking(this,e),this}setRGB(t,e,n,s=te.workingColorSpace){return this.r=t,this.g=e,this.b=n,te.colorSpaceToWorking(this,s),this}setHSL(t,e,n,s=te.workingColorSpace){if(t=Ac(t,1),e=Xt(e,0,1),n=Xt(n,0,1),e===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+e):n+e-n*e,o=2*n-r;this.r=Wl(o,r,t+1/3),this.g=Wl(o,r,t),this.b=Wl(o,r,t-1/3)}return te.colorSpaceToWorking(this,s),this}setStyle(t,e=Pe){function n(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+t+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(t)){let r,o=s[1],a=s[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,e);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:console.warn("THREE.Color: Unknown color model "+t)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(t)){let r=s[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(o===6)return this.setHex(parseInt(r,16),e);console.warn("THREE.Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=Pe){let n=ku[t.toLowerCase()];return n!==void 0?this.setHex(n,e):console.warn("THREE.Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=ni(t.r),this.g=ni(t.g),this.b=ni(t.b),this}copyLinearToSRGB(t){return this.r=xs(t.r),this.g=xs(t.g),this.b=xs(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=Pe){return te.workingToColorSpace(We.copy(this),t),Math.round(Xt(We.r*255,0,255))*65536+Math.round(Xt(We.g*255,0,255))*256+Math.round(Xt(We.b*255,0,255))}getHexString(t=Pe){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=te.workingColorSpace){te.workingToColorSpace(We.copy(this),e);let n=We.r,s=We.g,r=We.b,o=Math.max(n,s,r),a=Math.min(n,s,r),l,c,u=(a+o)/2;if(a===o)l=0,c=0;else{let h=o-a;switch(c=u<=.5?h/(o+a):h/(2-o-a),o){case n:l=(s-r)/h+(s<r?6:0);break;case s:l=(r-n)/h+2;break;case r:l=(n-s)/h+4;break}l/=6}return t.h=l,t.s=c,t.l=u,t}getRGB(t,e=te.workingColorSpace){return te.workingToColorSpace(We.copy(this),e),t.r=We.r,t.g=We.g,t.b=We.b,t}getStyle(t=Pe){te.workingToColorSpace(We.copy(this),t);let e=We.r,n=We.g,s=We.b;return t!==Pe?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(t,e,n){return this.getHSL(xi),this.setHSL(xi.h+t,xi.s+e,xi.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(xi),t.getHSL(fo);let n=ir(xi.h,fo.h,e),s=ir(xi.s,fo.s,e),r=ir(xi.l,fo.l,e);return this.setHSL(n,s,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,s=this.b,r=t.elements;return this.r=r[0]*e+r[3]*n+r[6]*s,this.g=r[1]*e+r[4]*n+r[7]*s,this.b=r[2]*e+r[5]*n+r[8]*s,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},We=new Ft;Ft.NAMES=ku;var rp=0,oi=class extends ri{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:rp++}),this.uuid=Ls(),this.name="",this.type="Material",this.blending=Fi,this.side=ii,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Ro,this.blendDst=Io,this.blendEquation=yi,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Ft(0,0,0),this.blendAlpha=0,this.depthFunc=Oi,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=nc,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Ni,this.stencilZFail=Ni,this.stencilZPass=Ni,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(let e in t){let n=t[e];if(n===void 0){console.warn(`THREE.Material: parameter '${e}' has value of undefined.`);continue}let s=this[e];if(s===void 0){console.warn(`THREE.Material: '${e}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,this.name!==""&&(n.name=this.name),this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(t).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(t).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(n.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(t).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(t).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(t).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(t).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(t).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.shadowSide!==null&&(n.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),this.blending!==Fi&&(n.blending=this.blending),this.side!==ii&&(n.side=this.side),this.vertexColors===!0&&(n.vertexColors=!0),this.opacity<1&&(n.opacity=this.opacity),this.transparent===!0&&(n.transparent=!0),this.blendSrc!==Ro&&(n.blendSrc=this.blendSrc),this.blendDst!==Io&&(n.blendDst=this.blendDst),this.blendEquation!==yi&&(n.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(n.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(n.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(n.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(n.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(n.blendAlpha=this.blendAlpha),this.depthFunc!==Oi&&(n.depthFunc=this.depthFunc),this.depthTest===!1&&(n.depthTest=this.depthTest),this.depthWrite===!1&&(n.depthWrite=this.depthWrite),this.colorWrite===!1&&(n.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(n.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==nc&&(n.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(n.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(n.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==Ni&&(n.stencilFail=this.stencilFail),this.stencilZFail!==Ni&&(n.stencilZFail=this.stencilZFail),this.stencilZPass!==Ni&&(n.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(n.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(n.rotation=this.rotation),this.polygonOffset===!0&&(n.polygonOffset=!0),this.polygonOffsetFactor!==0&&(n.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(n.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(n.linewidth=this.linewidth),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.dithering===!0&&(n.dithering=!0),this.alphaTest>0&&(n.alphaTest=this.alphaTest),this.alphaHash===!0&&(n.alphaHash=!0),this.alphaToCoverage===!0&&(n.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(n.premultipliedAlpha=!0),this.forceSinglePass===!0&&(n.forceSinglePass=!0),this.wireframe===!0&&(n.wireframe=!0),this.wireframeLinewidth>1&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(n.flatShading=!0),this.visible===!1&&(n.visible=!1),this.toneMapped===!1&&(n.toneMapped=!1),this.fog===!1&&(n.fog=!1),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(r){let o=[];for(let a in r){let l=r[a];delete l.metadata,o.push(l)}return o}if(e){let r=s(t.textures),o=s(t.images);r.length>0&&(n.textures=r),o.length>0&&(n.images=o)}return n}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;let e=t.clippingPlanes,n=null;if(e!==null){let s=e.length;n=new Array(s);for(let r=0;r!==s;++r)n[r]=e[r].clone()}return this.clippingPlanes=n,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}},ki=class extends oi{constructor(t){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Ft(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new un,this.combine=pc,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}},ei=op();function op(){let i=new ArrayBuffer(4),t=new Float32Array(i),e=new Uint32Array(i),n=new Uint32Array(512),s=new Uint32Array(512);for(let l=0;l<256;++l){let c=l-127;c<-27?(n[l]=0,n[l|256]=32768,s[l]=24,s[l|256]=24):c<-14?(n[l]=1024>>-c-14,n[l|256]=1024>>-c-14|32768,s[l]=-c-1,s[l|256]=-c-1):c<=15?(n[l]=c+15<<10,n[l|256]=c+15<<10|32768,s[l]=13,s[l|256]=13):c<128?(n[l]=31744,n[l|256]=64512,s[l]=24,s[l|256]=24):(n[l]=31744,n[l|256]=64512,s[l]=13,s[l|256]=13)}let r=new Uint32Array(2048),o=new Uint32Array(64),a=new Uint32Array(64);for(let l=1;l<1024;++l){let c=l<<13,u=0;for(;(c&8388608)===0;)c<<=1,u-=8388608;c&=-8388609,u+=947912704,r[l]=c|u}for(let l=1024;l<2048;++l)r[l]=939524096+(l-1024<<13);for(let l=1;l<31;++l)o[l]=l<<23;o[31]=1199570944,o[32]=2147483648;for(let l=33;l<63;++l)o[l]=2147483648+(l-32<<23);o[63]=3347054592;for(let l=1;l<64;++l)l!==32&&(a[l]=1024);return{floatView:t,uint32View:e,baseTable:n,shiftTable:s,mantissaTable:r,exponentTable:o,offsetTable:a}}function ap(i){Math.abs(i)>65504&&console.warn("THREE.DataUtils.toHalfFloat(): Value out of range."),i=Xt(i,-65504,65504),ei.floatView[0]=i;let t=ei.uint32View[0],e=t>>23&511;return ei.baseTable[e]+((t&8388607)>>ei.shiftTable[e])}function lp(i){let t=i>>10;return ei.uint32View[0]=ei.mantissaTable[ei.offsetTable[t]+(i&1023)]+ei.exponentTable[t],ei.floatView[0]}var Bn=class{static toHalfFloat(t){return ap(t)}static fromHalfFloat(t){return lp(t)}},Ce=new U,po=new mt,cp=0,fe=class{constructor(t,e,n=!1){if(Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:cp++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=ic,this.updateRanges=[],this.gpuType=je,this.version=0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[t+s]=e.array[n+s];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)po.fromBufferAttribute(this,e),po.applyMatrix3(t),this.setXY(e,po.x,po.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)Ce.fromBufferAttribute(this,e),Ce.applyMatrix3(t),this.setXYZ(e,Ce.x,Ce.y,Ce.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)Ce.fromBufferAttribute(this,e),Ce.applyMatrix4(t),this.setXYZ(e,Ce.x,Ce.y,Ce.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)Ce.fromBufferAttribute(this,e),Ce.applyNormalMatrix(t),this.setXYZ(e,Ce.x,Ce.y,Ce.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)Ce.fromBufferAttribute(this,e),Ce.transformDirection(t),this.setXYZ(e,Ce.x,Ce.y,Ce.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=gs(n,this.array)),n}setComponent(t,e,n){return this.normalized&&(n=Je(n,this.array)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=gs(e,this.array)),e}setX(t,e){return this.normalized&&(e=Je(e,this.array)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=gs(e,this.array)),e}setY(t,e){return this.normalized&&(e=Je(e,this.array)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=gs(e,this.array)),e}setZ(t,e){return this.normalized&&(e=Je(e,this.array)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=gs(e,this.array)),e}setW(t,e){return this.normalized&&(e=Je(e,this.array)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=Je(e,this.array),n=Je(n,this.array)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,s){return t*=this.itemSize,this.normalized&&(e=Je(e,this.array),n=Je(n,this.array),s=Je(s,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this}setXYZW(t,e,n,s,r){return t*=this.itemSize,this.normalized&&(e=Je(e,this.array),n=Je(n,this.array),s=Je(s,this.array),r=Je(r,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(t.name=this.name),this.usage!==ic&&(t.usage=this.usage),t}};var fr=class extends fe{constructor(t,e,n){super(new Uint16Array(t),e,n)}};var dr=class extends fe{constructor(t,e,n){super(new Uint32Array(t),e,n)}};var Jt=class extends fe{constructor(t,e,n){super(new Float32Array(t),e,n)}},hp=0,_n=new jt,Xl=new Le,us=new U,hn=new rn,js=new rn,Be=new U,de=class i extends ri{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:hp++}),this.uuid=Ls(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(Cc(t)?dr:fr)(t,1):this.index=t,this}setIndirect(t){return this.indirect=t,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new Gt().getNormalMatrix(t);n.applyNormalMatrix(r),n.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(t),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(t){return _n.makeRotationFromQuaternion(t),this.applyMatrix4(_n),this}rotateX(t){return _n.makeRotationX(t),this.applyMatrix4(_n),this}rotateY(t){return _n.makeRotationY(t),this.applyMatrix4(_n),this}rotateZ(t){return _n.makeRotationZ(t),this.applyMatrix4(_n),this}translate(t,e,n){return _n.makeTranslation(t,e,n),this.applyMatrix4(_n),this}scale(t,e,n){return _n.makeScale(t,e,n),this.applyMatrix4(_n),this}lookAt(t){return Xl.lookAt(t),Xl.updateMatrix(),this.applyMatrix4(Xl.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(us).negate(),this.translate(us.x,us.y,us.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let n=[];for(let s=0,r=t.length;s<r;s++){let o=t[s];n.push(o.x,o.y,o.z||0)}this.setAttribute("position",new Jt(n,3))}else{let n=Math.min(t.length,e.count);for(let s=0;s<n;s++){let r=t[s];e.setXYZ(s,r.x,r.y,r.z||0)}t.length>e.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new rn);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new U(-1/0,-1/0,-1/0),new U(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,s=e.length;n<s;n++){let r=e[n];hn.setFromBufferAttribute(r),this.morphTargetsRelative?(Be.addVectors(this.boundingBox.min,hn.min),this.boundingBox.expandByPoint(Be),Be.addVectors(this.boundingBox.max,hn.max),this.boundingBox.expandByPoint(Be)):(this.boundingBox.expandByPoint(hn.min),this.boundingBox.expandByPoint(hn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Pn);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new U,1/0);return}if(t){let n=this.boundingSphere.center;if(hn.setFromBufferAttribute(t),e)for(let r=0,o=e.length;r<o;r++){let a=e[r];js.setFromBufferAttribute(a),this.morphTargetsRelative?(Be.addVectors(hn.min,js.min),hn.expandByPoint(Be),Be.addVectors(hn.max,js.max),hn.expandByPoint(Be)):(hn.expandByPoint(js.min),hn.expandByPoint(js.max))}hn.getCenter(n);let s=0;for(let r=0,o=t.count;r<o;r++)Be.fromBufferAttribute(t,r),s=Math.max(s,n.distanceToSquared(Be));if(e)for(let r=0,o=e.length;r<o;r++){let a=e[r],l=this.morphTargetsRelative;for(let c=0,u=a.count;c<u;c++)Be.fromBufferAttribute(a,c),l&&(us.fromBufferAttribute(t,c),Be.add(us)),s=Math.max(s,n.distanceToSquared(Be))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=e.position,s=e.normal,r=e.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new fe(new Float32Array(4*n.count),4));let o=this.getAttribute("tangent"),a=[],l=[];for(let A=0;A<n.count;A++)a[A]=new U,l[A]=new U;let c=new U,u=new U,h=new U,d=new mt,f=new mt,g=new mt,x=new U,m=new U;function p(A,b,T){c.fromBufferAttribute(n,A),u.fromBufferAttribute(n,b),h.fromBufferAttribute(n,T),d.fromBufferAttribute(r,A),f.fromBufferAttribute(r,b),g.fromBufferAttribute(r,T),u.sub(c),h.sub(c),f.sub(d),g.sub(d);let C=1/(f.x*g.y-g.x*f.y);isFinite(C)&&(x.copy(u).multiplyScalar(g.y).addScaledVector(h,-f.y).multiplyScalar(C),m.copy(h).multiplyScalar(f.x).addScaledVector(u,-g.x).multiplyScalar(C),a[A].add(x),a[b].add(x),a[T].add(x),l[A].add(m),l[b].add(m),l[T].add(m))}let y=this.groups;y.length===0&&(y=[{start:0,count:t.count}]);for(let A=0,b=y.length;A<b;++A){let T=y[A],C=T.start,I=T.count;for(let L=C,D=C+I;L<D;L+=3)p(t.getX(L+0),t.getX(L+1),t.getX(L+2))}let M=new U,_=new U,S=new U,v=new U;function w(A){S.fromBufferAttribute(s,A),v.copy(S);let b=a[A];M.copy(b),M.sub(S.multiplyScalar(S.dot(b))).normalize(),_.crossVectors(v,b);let C=_.dot(l[A])<0?-1:1;o.setXYZW(A,M.x,M.y,M.z,C)}for(let A=0,b=y.length;A<b;++A){let T=y[A],C=T.start,I=T.count;for(let L=C,D=C+I;L<D;L+=3)w(t.getX(L+0)),w(t.getX(L+1)),w(t.getX(L+2))}}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0)n=new fe(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let d=0,f=n.count;d<f;d++)n.setXYZ(d,0,0,0);let s=new U,r=new U,o=new U,a=new U,l=new U,c=new U,u=new U,h=new U;if(t)for(let d=0,f=t.count;d<f;d+=3){let g=t.getX(d+0),x=t.getX(d+1),m=t.getX(d+2);s.fromBufferAttribute(e,g),r.fromBufferAttribute(e,x),o.fromBufferAttribute(e,m),u.subVectors(o,r),h.subVectors(s,r),u.cross(h),a.fromBufferAttribute(n,g),l.fromBufferAttribute(n,x),c.fromBufferAttribute(n,m),a.add(u),l.add(u),c.add(u),n.setXYZ(g,a.x,a.y,a.z),n.setXYZ(x,l.x,l.y,l.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let d=0,f=e.count;d<f;d+=3)s.fromBufferAttribute(e,d+0),r.fromBufferAttribute(e,d+1),o.fromBufferAttribute(e,d+2),u.subVectors(o,r),h.subVectors(s,r),u.cross(h),n.setXYZ(d+0,u.x,u.y,u.z),n.setXYZ(d+1,u.x,u.y,u.z),n.setXYZ(d+2,u.x,u.y,u.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)Be.fromBufferAttribute(t,e),Be.normalize(),t.setXYZ(e,Be.x,Be.y,Be.z)}toNonIndexed(){function t(a,l){let c=a.array,u=a.itemSize,h=a.normalized,d=new c.constructor(l.length*u),f=0,g=0;for(let x=0,m=l.length;x<m;x++){a.isInterleavedBufferAttribute?f=l[x]*a.data.stride+a.offset:f=l[x]*u;for(let p=0;p<u;p++)d[g++]=c[f++]}return new fe(d,u,h)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new i,n=this.index.array,s=this.attributes;for(let a in s){let l=s[a],c=t(l,n);e.setAttribute(a,c)}let r=this.morphAttributes;for(let a in r){let l=[],c=r[a];for(let u=0,h=c.length;u<h;u++){let d=c[u],f=t(d,n);l.push(f)}e.morphAttributes[a]=l}e.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let a=0,l=o.length;a<l;a++){let c=o[a];e.addGroup(c.start,c.count,c.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.type,this.name!==""&&(t.name=this.name),Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0){let l=this.parameters;for(let c in l)l[c]!==void 0&&(t[c]=l[c]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let n=this.attributes;for(let l in n){let c=n[l];t.data.attributes[l]=c.toJSON(t.data)}let s={},r=!1;for(let l in this.morphAttributes){let c=this.morphAttributes[l],u=[];for(let h=0,d=c.length;h<d;h++){let f=c[h];u.push(f.toJSON(t.data))}u.length>0&&(s[l]=u,r=!0)}r&&(t.data.morphAttributes=s,t.data.morphTargetsRelative=this.morphTargetsRelative);let o=this.groups;o.length>0&&(t.data.groups=JSON.parse(JSON.stringify(o)));let a=this.boundingSphere;return a!==null&&(t.data.boundingSphere=a.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let n=t.index;n!==null&&this.setIndex(n.clone());let s=t.attributes;for(let c in s){let u=s[c];this.setAttribute(c,u.clone(e))}let r=t.morphAttributes;for(let c in r){let u=[],h=r[c];for(let d=0,f=h.length;d<f;d++)u.push(h[d].clone(e));this.morphAttributes[c]=u}this.morphTargetsRelative=t.morphTargetsRelative;let o=t.groups;for(let c=0,u=o.length;c<u;c++){let h=o[c];this.addGroup(h.start,h.count,h.materialIndex)}let a=t.boundingBox;a!==null&&(this.boundingBox=a.clone());let l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}},kh=new jt,Di=new hr,mo=new Pn,Vh=new U,go=new U,xo=new U,_o=new U,ql=new U,vo=new U,Hh=new U,yo=new U,Te=class extends Le{constructor(t=new de,e=new ki){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=t.morphTargetInfluences.slice()),t.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary)),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let s=e[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}getVertexPosition(t,e){let n=this.geometry,s=n.attributes.position,r=n.morphAttributes.position,o=n.morphTargetsRelative;e.fromBufferAttribute(s,t);let a=this.morphTargetInfluences;if(r&&a){vo.set(0,0,0);for(let l=0,c=r.length;l<c;l++){let u=a[l],h=r[l];u!==0&&(ql.fromBufferAttribute(h,t),o?vo.addScaledVector(ql,u):vo.addScaledVector(ql.sub(e),u))}e.add(vo)}return e}raycast(t,e){let n=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),mo.copy(n.boundingSphere),mo.applyMatrix4(r),Di.copy(t.ray).recast(t.near),!(mo.containsPoint(Di.origin)===!1&&(Di.intersectSphere(mo,Vh)===null||Di.origin.distanceToSquared(Vh)>(t.far-t.near)**2))&&(kh.copy(r).invert(),Di.copy(t.ray).applyMatrix4(kh),!(n.boundingBox!==null&&Di.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(t,e,Di)))}_computeIntersections(t,e,n){let s,r=this.geometry,o=this.material,a=r.index,l=r.attributes.position,c=r.attributes.uv,u=r.attributes.uv1,h=r.attributes.normal,d=r.groups,f=r.drawRange;if(a!==null)if(Array.isArray(o))for(let g=0,x=d.length;g<x;g++){let m=d[g],p=o[m.materialIndex],y=Math.max(m.start,f.start),M=Math.min(a.count,Math.min(m.start+m.count,f.start+f.count));for(let _=y,S=M;_<S;_+=3){let v=a.getX(_),w=a.getX(_+1),A=a.getX(_+2);s=Mo(this,p,t,n,c,u,h,v,w,A),s&&(s.faceIndex=Math.floor(_/3),s.face.materialIndex=m.materialIndex,e.push(s))}}else{let g=Math.max(0,f.start),x=Math.min(a.count,f.start+f.count);for(let m=g,p=x;m<p;m+=3){let y=a.getX(m),M=a.getX(m+1),_=a.getX(m+2);s=Mo(this,o,t,n,c,u,h,y,M,_),s&&(s.faceIndex=Math.floor(m/3),e.push(s))}}else if(l!==void 0)if(Array.isArray(o))for(let g=0,x=d.length;g<x;g++){let m=d[g],p=o[m.materialIndex],y=Math.max(m.start,f.start),M=Math.min(l.count,Math.min(m.start+m.count,f.start+f.count));for(let _=y,S=M;_<S;_+=3){let v=_,w=_+1,A=_+2;s=Mo(this,p,t,n,c,u,h,v,w,A),s&&(s.faceIndex=Math.floor(_/3),s.face.materialIndex=m.materialIndex,e.push(s))}}else{let g=Math.max(0,f.start),x=Math.min(l.count,f.start+f.count);for(let m=g,p=x;m<p;m+=3){let y=m,M=m+1,_=m+2;s=Mo(this,o,t,n,c,u,h,y,M,_),s&&(s.faceIndex=Math.floor(m/3),e.push(s))}}}};function up(i,t,e,n,s,r,o,a){let l;if(t.side===De?l=n.intersectTriangle(o,r,s,!0,a):l=n.intersectTriangle(s,r,o,t.side===ii,a),l===null)return null;yo.copy(a),yo.applyMatrix4(i.matrixWorld);let c=e.ray.origin.distanceTo(yo);return c<e.near||c>e.far?null:{distance:c,point:yo.clone(),object:i}}function Mo(i,t,e,n,s,r,o,a,l,c){i.getVertexPosition(a,go),i.getVertexPosition(l,xo),i.getVertexPosition(c,_o);let u=up(i,t,e,n,go,xo,_o,Hh);if(u){let h=new U;vi.getBarycoord(Hh,go,xo,_o,h),s&&(u.uv=vi.getInterpolatedAttribute(s,a,l,c,h,new mt)),r&&(u.uv1=vi.getInterpolatedAttribute(r,a,l,c,h,new mt)),o&&(u.normal=vi.getInterpolatedAttribute(o,a,l,c,h,new U),u.normal.dot(n.direction)>0&&u.normal.multiplyScalar(-1));let d={a,b:l,c,normal:new U,materialIndex:0};vi.getNormal(go,xo,_o,d.normal),u.face=d,u.barycoord=h}return u}var yn=class i extends de{constructor(t=1,e=1,n=1,s=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:s,heightSegments:r,depthSegments:o};let a=this;s=Math.floor(s),r=Math.floor(r),o=Math.floor(o);let l=[],c=[],u=[],h=[],d=0,f=0;g("z","y","x",-1,-1,n,e,t,o,r,0),g("z","y","x",1,-1,n,e,-t,o,r,1),g("x","z","y",1,1,t,n,e,s,o,2),g("x","z","y",1,-1,t,n,-e,s,o,3),g("x","y","z",1,-1,t,e,n,s,r,4),g("x","y","z",-1,-1,t,e,-n,s,r,5),this.setIndex(l),this.setAttribute("position",new Jt(c,3)),this.setAttribute("normal",new Jt(u,3)),this.setAttribute("uv",new Jt(h,2));function g(x,m,p,y,M,_,S,v,w,A,b){let T=_/w,C=S/A,I=_/2,L=S/2,D=v/2,O=w+1,N=A+1,G=0,V=0,q=new U;for(let Z=0;Z<N;Z++){let it=Z*C-L;for(let xt=0;xt<O;xt++){let Bt=xt*T-I;q[x]=Bt*y,q[m]=it*M,q[p]=D,c.push(q.x,q.y,q.z),q[x]=0,q[m]=0,q[p]=v>0?1:-1,u.push(q.x,q.y,q.z),h.push(xt/w),h.push(1-Z/A),G+=1}}for(let Z=0;Z<A;Z++)for(let it=0;it<w;it++){let xt=d+it+O*Z,Bt=d+it+O*(Z+1),ee=d+(it+1)+O*(Z+1),Zt=d+(it+1)+O*Z;l.push(xt,Bt,Zt),l.push(Bt,ee,Zt),V+=6}a.addGroup(f,V,b),f+=V,d+=G}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}};function Zi(i){let t={};for(let e in i){t[e]={};for(let n in i[e]){let s=i[e][n];s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)?s.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=s.clone():Array.isArray(s)?t[e][n]=s.slice():t[e][n]=s}}return t}function Ye(i){let t={};for(let e=0;e<i.length;e++){let n=Zi(i[e]);for(let s in n)t[s]=n[s]}return t}function fp(i){let t=[];for(let e=0;e<i.length;e++)t.push(i[e].clone());return t}function Rc(i){let t=i.getRenderTarget();return t===null?i.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:te.workingColorSpace}var Vu={clone:Zi,merge:Ye},dp=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,pp=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,ge=class extends oi{constructor(t){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=dp,this.fragmentShader=pp,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=Zi(t.uniforms),this.uniformsGroups=fp(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this}toJSON(t){let e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(let s in this.uniforms){let o=this.uniforms[s].value;o&&o.isTexture?e.uniforms[s]={type:"t",value:o.toJSON(t).uuid}:o&&o.isColor?e.uniforms[s]={type:"c",value:o.getHex()}:o&&o.isVector2?e.uniforms[s]={type:"v2",value:o.toArray()}:o&&o.isVector3?e.uniforms[s]={type:"v3",value:o.toArray()}:o&&o.isVector4?e.uniforms[s]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?e.uniforms[s]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?e.uniforms[s]={type:"m4",value:o.toArray()}:e.uniforms[s]={value:o}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;let n={};for(let s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(e.extensions=n),e}},pr=class extends Le{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new jt,this.projectionMatrix=new jt,this.projectionMatrixInverse=new jt,this.coordinateSystem=Rn,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(t,e){super.updateWorldMatrix(t,e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}},_i=new U,Gh=new mt,Wh=new mt,ze=class extends pr{constructor(t=50,e=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){let e=.5*this.getFilmHeight()/t;this.fov=zi*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){let t=Math.tan(nr*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return zi*2*Math.atan(Math.tan(nr*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,n){_i.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(_i.x,_i.y).multiplyScalar(-t/_i.z),_i.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(_i.x,_i.y).multiplyScalar(-t/_i.z)}getViewSize(t,e){return this.getViewBounds(t,Gh,Wh),e.subVectors(Wh,Gh)}setViewOffset(t,e,n,s,r,o){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=this.near,e=t*Math.tan(nr*.5*this.fov)/this.zoom,n=2*e,s=this.aspect*n,r=-.5*s,o=this.view;if(this.view!==null&&this.view.enabled){let l=o.fullWidth,c=o.fullHeight;r+=o.offsetX*s/l,e-=o.offsetY*n/c,s*=o.width/l,n*=o.height/c}let a=this.filmOffset;a!==0&&(r+=t*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,e,e-n,t,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}},fs=-90,ds=1,Fo=class extends Le{constructor(t,e,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new ze(fs,ds,t,e);s.layers=this.layers,this.add(s);let r=new ze(fs,ds,t,e);r.layers=this.layers,this.add(r);let o=new ze(fs,ds,t,e);o.layers=this.layers,this.add(o);let a=new ze(fs,ds,t,e);a.layers=this.layers,this.add(a);let l=new ze(fs,ds,t,e);l.layers=this.layers,this.add(l);let c=new ze(fs,ds,t,e);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let t=this.coordinateSystem,e=this.children.concat(),[n,s,r,o,a,l]=e;for(let c of e)this.remove(c);if(t===Rn)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(t===lr)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(let c of e)this.add(c),c.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());let[r,o,a,l,c,u]=this.children,h=t.getRenderTarget(),d=t.getActiveCubeFace(),f=t.getActiveMipmapLevel(),g=t.xr.enabled;t.xr.enabled=!1;let x=n.texture.generateMipmaps;n.texture.generateMipmaps=!1,t.setRenderTarget(n,0,s),t.render(e,r),t.setRenderTarget(n,1,s),t.render(e,o),t.setRenderTarget(n,2,s),t.render(e,a),t.setRenderTarget(n,3,s),t.render(e,l),t.setRenderTarget(n,4,s),t.render(e,c),n.texture.generateMipmaps=x,t.setRenderTarget(n,5,s),t.render(e,u),t.setRenderTarget(h,d,f),t.xr.enabled=g,n.texture.needsPMREMUpdate=!0}},mr=class extends Xe{constructor(t=[],e=qi,n,s,r,o,a,l,c,u){super(t,e,n,s,r,o,a,l,c,u),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}},Oo=class extends Ke{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;let n={width:t,height:t,depth:1},s=[n,n,n,n,n,n];this.texture=new mr(s),this._setTextureOptions(e),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},s=new yn(5,5,5),r=new ge({name:"CubemapFromEquirect",uniforms:Zi(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:De,blending:ai});r.uniforms.tEquirect.value=e;let o=new Te(s,r),a=e.minFilter;return e.minFilter===ci&&(e.minFilter=we),new Fo(1,10,this).update(t,o),e.minFilter=a,o.geometry.dispose(),o.material.dispose(),this}clear(t,e=!0,n=!0,s=!0){let r=t.getRenderTarget();for(let o=0;o<6;o++)t.setRenderTarget(this,o),t.clear(e,n,s);t.setRenderTarget(r)}},In=class extends Le{constructor(){super(),this.isGroup=!0,this.type="Group"}},mp={type:"move"},Ss=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new In,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new In,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new U,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new U),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new In,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new U,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new U),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){let e=this._hand;if(e)for(let n of t.hand.values())this._getHandJoint(e,n)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,n){let s=null,r=null,o=null,a=this._targetRay,l=this._grip,c=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(c&&t.hand){o=!0;for(let x of t.hand.values()){let m=e.getJointPose(x,n),p=this._getHandJoint(c,x);m!==null&&(p.matrix.fromArray(m.transform.matrix),p.matrix.decompose(p.position,p.rotation,p.scale),p.matrixWorldNeedsUpdate=!0,p.jointRadius=m.radius),p.visible=m!==null}let u=c.joints["index-finger-tip"],h=c.joints["thumb-tip"],d=u.position.distanceTo(h.position),f=.02,g=.005;c.inputState.pinching&&d>f+g?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!c.inputState.pinching&&d<=f-g&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else l!==null&&t.gripSpace&&(r=e.getPose(t.gripSpace,n),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.rotation,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1));a!==null&&(s=e.getPose(t.targetRaySpace,n),s===null&&r!==null&&(s=r),s!==null&&(a.matrix.fromArray(s.transform.matrix),a.matrix.decompose(a.position,a.rotation,a.scale),a.matrixWorldNeedsUpdate=!0,s.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(s.linearVelocity)):a.hasLinearVelocity=!1,s.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(s.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(mp)))}return a!==null&&(a.visible=s!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=o!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){let n=new In;n.matrixAutoUpdate=!1,n.visible=!1,t.joints[e.jointName]=n,t.add(n)}return t.joints[e.jointName]}},gr=class i{constructor(t,e=25e-5){this.isFogExp2=!0,this.name="",this.color=new Ft(t),this.density=e}clone(){return new i(this.color,this.density)}toJSON(){return{type:"FogExp2",name:this.name,color:this.color.getHex(),density:this.density}}};var xr=class extends Le{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new un,this.environmentIntensity=1,this.environmentRotation=new un,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),t.background!==null&&(this.background=t.background.clone()),t.environment!==null&&(this.environment=t.environment.clone()),t.fog!==null&&(this.fog=t.fog.clone()),this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),t.overrideMaterial!==null&&(this.overrideMaterial=t.overrideMaterial.clone()),this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){let e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(e.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(e.object.backgroundIntensity=this.backgroundIntensity),e.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(e.object.environmentIntensity=this.environmentIntensity),e.object.environmentRotation=this.environmentRotation.toArray(),e}};var _r=class extends Xe{constructor(t=null,e=1,n=1,s,r,o,a,l,c=sn,u=sn,h,d){super(null,o,a,l,c,u,s,r,h,d),this.isDataTexture=!0,this.image={data:t,width:e,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var ws=class extends fe{constructor(t,e,n,s=1){super(t,e,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=s}copy(t){return super.copy(t),this.meshPerAttribute=t.meshPerAttribute,this}toJSON(){let t=super.toJSON();return t.meshPerAttribute=this.meshPerAttribute,t.isInstancedBufferAttribute=!0,t}},ps=new jt,Xh=new jt,bo=[],qh=new rn,gp=new jt,Qs=new Te,tr=new Pn,vr=class extends Te{constructor(t,e,n){super(t,e),this.isInstancedMesh=!0,this.instanceMatrix=new ws(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let s=0;s<n;s++)this.setMatrixAt(s,gp)}computeBoundingBox(){let t=this.geometry,e=this.count;this.boundingBox===null&&(this.boundingBox=new rn),t.boundingBox===null&&t.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<e;n++)this.getMatrixAt(n,ps),qh.copy(t.boundingBox).applyMatrix4(ps),this.boundingBox.union(qh)}computeBoundingSphere(){let t=this.geometry,e=this.count;this.boundingSphere===null&&(this.boundingSphere=new Pn),t.boundingSphere===null&&t.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<e;n++)this.getMatrixAt(n,ps),tr.copy(t.boundingSphere).applyMatrix4(ps),this.boundingSphere.union(tr)}copy(t,e){return super.copy(t,e),this.instanceMatrix.copy(t.instanceMatrix),t.morphTexture!==null&&(this.morphTexture=t.morphTexture.clone()),t.instanceColor!==null&&(this.instanceColor=t.instanceColor.clone()),this.count=t.count,t.boundingBox!==null&&(this.boundingBox=t.boundingBox.clone()),t.boundingSphere!==null&&(this.boundingSphere=t.boundingSphere.clone()),this}getColorAt(t,e){e.fromArray(this.instanceColor.array,t*3)}getMatrixAt(t,e){e.fromArray(this.instanceMatrix.array,t*16)}getMorphAt(t,e){let n=e.morphTargetInfluences,s=this.morphTexture.source.data.data,r=n.length+1,o=t*r+1;for(let a=0;a<n.length;a++)n[a]=s[o+a]}raycast(t,e){let n=this.matrixWorld,s=this.count;if(Qs.geometry=this.geometry,Qs.material=this.material,Qs.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),tr.copy(this.boundingSphere),tr.applyMatrix4(n),t.ray.intersectsSphere(tr)!==!1))for(let r=0;r<s;r++){this.getMatrixAt(r,ps),Xh.multiplyMatrices(n,ps),Qs.matrixWorld=Xh,Qs.raycast(t,bo);for(let o=0,a=bo.length;o<a;o++){let l=bo[o];l.instanceId=r,l.object=this,e.push(l)}bo.length=0}}setColorAt(t,e){this.instanceColor===null&&(this.instanceColor=new ws(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),e.toArray(this.instanceColor.array,t*3)}setMatrixAt(t,e){e.toArray(this.instanceMatrix.array,t*16)}setMorphAt(t,e){let n=e.morphTargetInfluences,s=n.length+1;this.morphTexture===null&&(this.morphTexture=new _r(new Float32Array(s*this.count),s,this.count,ya,je));let r=this.morphTexture.source.data.data,o=0;for(let c=0;c<n.length;c++)o+=n[c];let a=this.geometry.morphTargetsRelative?1:1-o,l=s*t;r[l]=a,r.set(n,l+1)}updateMorphTargets(){}dispose(){this.dispatchEvent({type:"dispose"}),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}},Yl=new U,xp=new U,_p=new Gt,Fn=class{constructor(t=new U(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,n,s){return this.normal.set(t,e,n),this.constant=s,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,n){let s=Yl.subVectors(n,e).cross(xp.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(s,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){let t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e){let n=t.delta(Yl),s=this.normal.dot(n);if(s===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;let r=-(t.start.dot(this.normal)+this.constant)/s;return r<0||r>1?null:e.copy(t.start).addScaledVector(n,r)}intersectsLine(t){let e=this.distanceToPoint(t.start),n=this.distanceToPoint(t.end);return e<0&&n>0||n<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){let n=e||_p.getNormalMatrix(t),s=this.coplanarPoint(Yl).applyMatrix4(t),r=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}},Ui=new Pn,vp=new mt(.5,.5),So=new U,Ts=class{constructor(t=new Fn,e=new Fn,n=new Fn,s=new Fn,r=new Fn,o=new Fn){this.planes=[t,e,n,s,r,o]}set(t,e,n,s,r,o){let a=this.planes;return a[0].copy(t),a[1].copy(e),a[2].copy(n),a[3].copy(s),a[4].copy(r),a[5].copy(o),this}copy(t){let e=this.planes;for(let n=0;n<6;n++)e[n].copy(t.planes[n]);return this}setFromProjectionMatrix(t,e=Rn,n=!1){let s=this.planes,r=t.elements,o=r[0],a=r[1],l=r[2],c=r[3],u=r[4],h=r[5],d=r[6],f=r[7],g=r[8],x=r[9],m=r[10],p=r[11],y=r[12],M=r[13],_=r[14],S=r[15];if(s[0].setComponents(c-o,f-u,p-g,S-y).normalize(),s[1].setComponents(c+o,f+u,p+g,S+y).normalize(),s[2].setComponents(c+a,f+h,p+x,S+M).normalize(),s[3].setComponents(c-a,f-h,p-x,S-M).normalize(),n)s[4].setComponents(l,d,m,_).normalize(),s[5].setComponents(c-l,f-d,p-m,S-_).normalize();else if(s[4].setComponents(c-l,f-d,p-m,S-_).normalize(),e===Rn)s[5].setComponents(c+l,f+d,p+m,S+_).normalize();else if(e===lr)s[5].setComponents(l,d,m,_).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),Ui.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{let e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),Ui.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(Ui)}intersectsSprite(t){Ui.center.set(0,0,0);let e=vp.distanceTo(t.center);return Ui.radius=.7071067811865476+e,Ui.applyMatrix4(t.matrixWorld),this.intersectsSphere(Ui)}intersectsSphere(t){let e=this.planes,n=t.center,s=-t.radius;for(let r=0;r<6;r++)if(e[r].distanceToPoint(n)<s)return!1;return!0}intersectsBox(t){let e=this.planes;for(let n=0;n<6;n++){let s=e[n];if(So.x=s.normal.x>0?t.max.x:t.min.x,So.y=s.normal.y>0?t.max.y:t.min.y,So.z=s.normal.z>0?t.max.z:t.min.z,s.distanceToPoint(So)<0)return!1}return!0}containsPoint(t){let e=this.planes;for(let n=0;n<6;n++)if(e[n].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}};var Bo=class extends oi{constructor(t){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new Ft(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.alphaMap=t.alphaMap,this.size=t.size,this.sizeAttenuation=t.sizeAttenuation,this.fog=t.fog,this}},Yh=new jt,sc=new hr,wo=new Pn,To=new U,yr=class extends Le{constructor(t=new de,e=new Bo){super(),this.isPoints=!0,this.type="Points",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}raycast(t,e){let n=this.geometry,s=this.matrixWorld,r=t.params.Points.threshold,o=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),wo.copy(n.boundingSphere),wo.applyMatrix4(s),wo.radius+=r,t.ray.intersectsSphere(wo)===!1)return;Yh.copy(s).invert(),sc.copy(t.ray).applyMatrix4(Yh);let a=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=a*a,c=n.index,h=n.attributes.position;if(c!==null){let d=Math.max(0,o.start),f=Math.min(c.count,o.start+o.count);for(let g=d,x=f;g<x;g++){let m=c.getX(g);To.fromBufferAttribute(h,m),Zh(To,m,l,s,t,e,this)}}else{let d=Math.max(0,o.start),f=Math.min(h.count,o.start+o.count);for(let g=d,x=f;g<x;g++)To.fromBufferAttribute(h,g),Zh(To,g,l,s,t,e,this)}}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let s=e[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}};function Zh(i,t,e,n,s,r,o){let a=sc.distanceSqToPoint(i);if(a<e){let l=new U;sc.closestPointToPoint(i,l),l.applyMatrix4(n);let c=s.ray.origin.distanceTo(l);if(c<s.near||c>s.far)return;r.push({distance:c,distanceToRay:Math.sqrt(a),point:l,index:t,face:null,faceIndex:null,barycoord:null,object:o})}}var Mr=class extends Xe{constructor(t,e,n,s,r,o,a,l,c){super(t,e,n,s,r,o,a,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}},Vi=class extends Xe{constructor(t,e,n=Vn,s,r,o,a=sn,l=sn,c,u=vs,h=1){if(u!==vs&&u!==Ps)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let d={width:t,height:e,depth:h};super(d,s,r,o,a,l,u,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.source=new bs(Object.assign({},t.image)),this.compareFunction=t.compareFunction,this}toJSON(t){let e=super.toJSON(t);return this.compareFunction!==null&&(e.compareFunction=this.compareFunction),e}},br=class extends Xe{constructor(t=null){super(),this.sourceTexture=t,this.isExternalTexture=!0}copy(t){return super.copy(t),this.sourceTexture=t.sourceTexture,this}};var zn=class i extends de{constructor(t=1,e=1,n=1,s=32,r=1,o=!1,a=0,l=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:t,radiusBottom:e,height:n,radialSegments:s,heightSegments:r,openEnded:o,thetaStart:a,thetaLength:l};let c=this;s=Math.floor(s),r=Math.floor(r);let u=[],h=[],d=[],f=[],g=0,x=[],m=n/2,p=0;y(),o===!1&&(t>0&&M(!0),e>0&&M(!1)),this.setIndex(u),this.setAttribute("position",new Jt(h,3)),this.setAttribute("normal",new Jt(d,3)),this.setAttribute("uv",new Jt(f,2));function y(){let _=new U,S=new U,v=0,w=(e-t)/n;for(let A=0;A<=r;A++){let b=[],T=A/r,C=T*(e-t)+t;for(let I=0;I<=s;I++){let L=I/s,D=L*l+a,O=Math.sin(D),N=Math.cos(D);S.x=C*O,S.y=-T*n+m,S.z=C*N,h.push(S.x,S.y,S.z),_.set(O,w,N).normalize(),d.push(_.x,_.y,_.z),f.push(L,1-T),b.push(g++)}x.push(b)}for(let A=0;A<s;A++)for(let b=0;b<r;b++){let T=x[b][A],C=x[b+1][A],I=x[b+1][A+1],L=x[b][A+1];(t>0||b!==0)&&(u.push(T,C,L),v+=3),(e>0||b!==r-1)&&(u.push(C,I,L),v+=3)}c.addGroup(p,v,0),p+=v}function M(_){let S=g,v=new mt,w=new U,A=0,b=_===!0?t:e,T=_===!0?1:-1;for(let I=1;I<=s;I++)h.push(0,m*T,0),d.push(0,T,0),f.push(.5,.5),g++;let C=g;for(let I=0;I<=s;I++){let D=I/s*l+a,O=Math.cos(D),N=Math.sin(D);w.x=b*N,w.y=m*T,w.z=b*O,h.push(w.x,w.y,w.z),d.push(0,T,0),v.x=O*.5+.5,v.y=N*.5*T+.5,f.push(v.x,v.y),g++}for(let I=0;I<s;I++){let L=S+I,D=C+I;_===!0?u.push(D,D+1,L):u.push(D+1,D,L),A+=3}c.addGroup(p,A,_===!0?1:2),p+=A}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}};var zo=class i extends de{constructor(t=[],e=[],n=1,s=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:t,indices:e,radius:n,detail:s};let r=[],o=[];a(s),c(n),u(),this.setAttribute("position",new Jt(r,3)),this.setAttribute("normal",new Jt(r.slice(),3)),this.setAttribute("uv",new Jt(o,2)),s===0?this.computeVertexNormals():this.normalizeNormals();function a(y){let M=new U,_=new U,S=new U;for(let v=0;v<e.length;v+=3)f(e[v+0],M),f(e[v+1],_),f(e[v+2],S),l(M,_,S,y)}function l(y,M,_,S){let v=S+1,w=[];for(let A=0;A<=v;A++){w[A]=[];let b=y.clone().lerp(_,A/v),T=M.clone().lerp(_,A/v),C=v-A;for(let I=0;I<=C;I++)I===0&&A===v?w[A][I]=b:w[A][I]=b.clone().lerp(T,I/C)}for(let A=0;A<v;A++)for(let b=0;b<2*(v-A)-1;b++){let T=Math.floor(b/2);b%2===0?(d(w[A][T+1]),d(w[A+1][T]),d(w[A][T])):(d(w[A][T+1]),d(w[A+1][T+1]),d(w[A+1][T]))}}function c(y){let M=new U;for(let _=0;_<r.length;_+=3)M.x=r[_+0],M.y=r[_+1],M.z=r[_+2],M.normalize().multiplyScalar(y),r[_+0]=M.x,r[_+1]=M.y,r[_+2]=M.z}function u(){let y=new U;for(let M=0;M<r.length;M+=3){y.x=r[M+0],y.y=r[M+1],y.z=r[M+2];let _=m(y)/2/Math.PI+.5,S=p(y)/Math.PI+.5;o.push(_,1-S)}g(),h()}function h(){for(let y=0;y<o.length;y+=6){let M=o[y+0],_=o[y+2],S=o[y+4],v=Math.max(M,_,S),w=Math.min(M,_,S);v>.9&&w<.1&&(M<.2&&(o[y+0]+=1),_<.2&&(o[y+2]+=1),S<.2&&(o[y+4]+=1))}}function d(y){r.push(y.x,y.y,y.z)}function f(y,M){let _=y*3;M.x=t[_+0],M.y=t[_+1],M.z=t[_+2]}function g(){let y=new U,M=new U,_=new U,S=new U,v=new mt,w=new mt,A=new mt;for(let b=0,T=0;b<r.length;b+=9,T+=6){y.set(r[b+0],r[b+1],r[b+2]),M.set(r[b+3],r[b+4],r[b+5]),_.set(r[b+6],r[b+7],r[b+8]),v.set(o[T+0],o[T+1]),w.set(o[T+2],o[T+3]),A.set(o[T+4],o[T+5]),S.copy(y).add(M).add(_).divideScalar(3);let C=m(S);x(v,T+0,y,C),x(w,T+2,M,C),x(A,T+4,_,C)}}function x(y,M,_,S){S<0&&y.x===1&&(o[M]=y.x-1),_.x===0&&_.z===0&&(o[M]=S/2/Math.PI+.5)}function m(y){return Math.atan2(y.z,-y.x)}function p(y){return Math.atan2(-y.y,Math.sqrt(y.x*y.x+y.z*y.z))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.vertices,t.indices,t.radius,t.details)}};var Mn=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){console.warn("THREE.Curve: .getPoint() not implemented.")}getPointAt(t,e){let n=this.getUtoTmapping(t);return this.getPoint(n,e)}getPoints(t=5){let e=[];for(let n=0;n<=t;n++)e.push(this.getPoint(n/t));return e}getSpacedPoints(t=5){let e=[];for(let n=0;n<=t;n++)e.push(this.getPointAt(n/t));return e}getLength(){let t=this.getLengths();return t[t.length-1]}getLengths(t=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===t+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let e=[],n,s=this.getPoint(0),r=0;e.push(0);for(let o=1;o<=t;o++)n=this.getPoint(o/t),r+=n.distanceTo(s),e.push(r),s=n;return this.cacheArcLengths=e,e}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(t,e=null){let n=this.getLengths(),s=0,r=n.length,o;e?o=e:o=t*n[r-1];let a=0,l=r-1,c;for(;a<=l;)if(s=Math.floor(a+(l-a)/2),c=n[s]-o,c<0)a=s+1;else if(c>0)l=s-1;else{l=s;break}if(s=l,n[s]===o)return s/(r-1);let u=n[s],d=n[s+1]-u,f=(o-u)/d;return(s+f)/(r-1)}getTangent(t,e){let s=t-1e-4,r=t+1e-4;s<0&&(s=0),r>1&&(r=1);let o=this.getPoint(s),a=this.getPoint(r),l=e||(o.isVector2?new mt:new U);return l.copy(a).sub(o).normalize(),l}getTangentAt(t,e){let n=this.getUtoTmapping(t);return this.getTangent(n,e)}computeFrenetFrames(t,e=!1){let n=new U,s=[],r=[],o=[],a=new U,l=new jt;for(let f=0;f<=t;f++){let g=f/t;s[f]=this.getTangentAt(g,new U)}r[0]=new U,o[0]=new U;let c=Number.MAX_VALUE,u=Math.abs(s[0].x),h=Math.abs(s[0].y),d=Math.abs(s[0].z);u<=c&&(c=u,n.set(1,0,0)),h<=c&&(c=h,n.set(0,1,0)),d<=c&&n.set(0,0,1),a.crossVectors(s[0],n).normalize(),r[0].crossVectors(s[0],a),o[0].crossVectors(s[0],r[0]);for(let f=1;f<=t;f++){if(r[f]=r[f-1].clone(),o[f]=o[f-1].clone(),a.crossVectors(s[f-1],s[f]),a.length()>Number.EPSILON){a.normalize();let g=Math.acos(Xt(s[f-1].dot(s[f]),-1,1));r[f].applyMatrix4(l.makeRotationAxis(a,g))}o[f].crossVectors(s[f],r[f])}if(e===!0){let f=Math.acos(Xt(r[0].dot(r[t]),-1,1));f/=t,s[0].dot(a.crossVectors(r[0],r[t]))>0&&(f=-f);for(let g=1;g<=t;g++)r[g].applyMatrix4(l.makeRotationAxis(s[g],f*g)),o[g].crossVectors(s[g],r[g])}return{tangents:s,normals:r,binormals:o}}clone(){return new this.constructor().copy(this)}copy(t){return this.arcLengthDivisions=t.arcLengthDivisions,this}toJSON(){let t={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return t.arcLengthDivisions=this.arcLengthDivisions,t.type=this.type,t}fromJSON(t){return this.arcLengthDivisions=t.arcLengthDivisions,this}},Sr=class extends Mn{constructor(t=0,e=0,n=1,s=1,r=0,o=Math.PI*2,a=!1,l=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=t,this.aY=e,this.xRadius=n,this.yRadius=s,this.aStartAngle=r,this.aEndAngle=o,this.aClockwise=a,this.aRotation=l}getPoint(t,e=new mt){let n=e,s=Math.PI*2,r=this.aEndAngle-this.aStartAngle,o=Math.abs(r)<Number.EPSILON;for(;r<0;)r+=s;for(;r>s;)r-=s;r<Number.EPSILON&&(o?r=0:r=s),this.aClockwise===!0&&!o&&(r===s?r=-s:r=r-s);let a=this.aStartAngle+t*r,l=this.aX+this.xRadius*Math.cos(a),c=this.aY+this.yRadius*Math.sin(a);if(this.aRotation!==0){let u=Math.cos(this.aRotation),h=Math.sin(this.aRotation),d=l-this.aX,f=c-this.aY;l=d*u-f*h+this.aX,c=d*h+f*u+this.aY}return n.set(l,c)}copy(t){return super.copy(t),this.aX=t.aX,this.aY=t.aY,this.xRadius=t.xRadius,this.yRadius=t.yRadius,this.aStartAngle=t.aStartAngle,this.aEndAngle=t.aEndAngle,this.aClockwise=t.aClockwise,this.aRotation=t.aRotation,this}toJSON(){let t=super.toJSON();return t.aX=this.aX,t.aY=this.aY,t.xRadius=this.xRadius,t.yRadius=this.yRadius,t.aStartAngle=this.aStartAngle,t.aEndAngle=this.aEndAngle,t.aClockwise=this.aClockwise,t.aRotation=this.aRotation,t}fromJSON(t){return super.fromJSON(t),this.aX=t.aX,this.aY=t.aY,this.xRadius=t.xRadius,this.yRadius=t.yRadius,this.aStartAngle=t.aStartAngle,this.aEndAngle=t.aEndAngle,this.aClockwise=t.aClockwise,this.aRotation=t.aRotation,this}},ko=class extends Sr{constructor(t,e,n,s,r,o){super(t,e,n,n,s,r,o),this.isArcCurve=!0,this.type="ArcCurve"}};function Ic(){let i=0,t=0,e=0,n=0;function s(r,o,a,l){i=r,t=a,e=-3*r+3*o-2*a-l,n=2*r-2*o+a+l}return{initCatmullRom:function(r,o,a,l,c){s(o,a,c*(a-r),c*(l-o))},initNonuniformCatmullRom:function(r,o,a,l,c,u,h){let d=(o-r)/c-(a-r)/(c+u)+(a-o)/u,f=(a-o)/u-(l-o)/(u+h)+(l-a)/h;d*=u,f*=u,s(o,a,d,f)},calc:function(r){let o=r*r,a=o*r;return i+t*r+e*o+n*a}}}var Ao=new U,Zl=new Ic,$l=new Ic,Jl=new Ic,As=class extends Mn{constructor(t=[],e=!1,n="centripetal",s=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=t,this.closed=e,this.curveType=n,this.tension=s}getPoint(t,e=new U){let n=e,s=this.points,r=s.length,o=(r-(this.closed?0:1))*t,a=Math.floor(o),l=o-a;this.closed?a+=a>0?0:(Math.floor(Math.abs(a)/r)+1)*r:l===0&&a===r-1&&(a=r-2,l=1);let c,u;this.closed||a>0?c=s[(a-1)%r]:(Ao.subVectors(s[0],s[1]).add(s[0]),c=Ao);let h=s[a%r],d=s[(a+1)%r];if(this.closed||a+2<r?u=s[(a+2)%r]:(Ao.subVectors(s[r-1],s[r-2]).add(s[r-1]),u=Ao),this.curveType==="centripetal"||this.curveType==="chordal"){let f=this.curveType==="chordal"?.5:.25,g=Math.pow(c.distanceToSquared(h),f),x=Math.pow(h.distanceToSquared(d),f),m=Math.pow(d.distanceToSquared(u),f);x<1e-4&&(x=1),g<1e-4&&(g=x),m<1e-4&&(m=x),Zl.initNonuniformCatmullRom(c.x,h.x,d.x,u.x,g,x,m),$l.initNonuniformCatmullRom(c.y,h.y,d.y,u.y,g,x,m),Jl.initNonuniformCatmullRom(c.z,h.z,d.z,u.z,g,x,m)}else this.curveType==="catmullrom"&&(Zl.initCatmullRom(c.x,h.x,d.x,u.x,this.tension),$l.initCatmullRom(c.y,h.y,d.y,u.y,this.tension),Jl.initCatmullRom(c.z,h.z,d.z,u.z,this.tension));return n.set(Zl.calc(l),$l.calc(l),Jl.calc(l)),n}copy(t){super.copy(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let s=t.points[e];this.points.push(s.clone())}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,n=this.points.length;e<n;e++){let s=this.points[e];t.points.push(s.toArray())}return t.closed=this.closed,t.curveType=this.curveType,t.tension=this.tension,t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let s=t.points[e];this.points.push(new U().fromArray(s))}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}};function $h(i,t,e,n,s){let r=(n-t)*.5,o=(s-e)*.5,a=i*i,l=i*a;return(2*e-2*n+r+o)*l+(-3*e+3*n-2*r-o)*a+r*i+e}function yp(i,t){let e=1-i;return e*e*t}function Mp(i,t){return 2*(1-i)*i*t}function bp(i,t){return i*i*t}function sr(i,t,e,n){return yp(i,t)+Mp(i,e)+bp(i,n)}function Sp(i,t){let e=1-i;return e*e*e*t}function wp(i,t){let e=1-i;return 3*e*e*i*t}function Tp(i,t){return 3*(1-i)*i*i*t}function Ap(i,t){return i*i*i*t}function rr(i,t,e,n,s){return Sp(i,t)+wp(i,e)+Tp(i,n)+Ap(i,s)}var Vo=class extends Mn{constructor(t=new mt,e=new mt,n=new mt,s=new mt){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=t,this.v1=e,this.v2=n,this.v3=s}getPoint(t,e=new mt){let n=e,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(rr(t,s.x,r.x,o.x,a.x),rr(t,s.y,r.y,o.y,a.y)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this.v3.copy(t.v3),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t.v3=this.v3.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this.v3.fromArray(t.v3),this}},Ho=class extends Mn{constructor(t=new U,e=new U,n=new U,s=new U){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=t,this.v1=e,this.v2=n,this.v3=s}getPoint(t,e=new U){let n=e,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(rr(t,s.x,r.x,o.x,a.x),rr(t,s.y,r.y,o.y,a.y),rr(t,s.z,r.z,o.z,a.z)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this.v3.copy(t.v3),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t.v3=this.v3.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this.v3.fromArray(t.v3),this}},Go=class extends Mn{constructor(t=new mt,e=new mt){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=t,this.v2=e}getPoint(t,e=new mt){let n=e;return t===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(t).add(this.v1)),n}getPointAt(t,e){return this.getPoint(t,e)}getTangent(t,e=new mt){return e.subVectors(this.v2,this.v1).normalize()}getTangentAt(t,e){return this.getTangent(t,e)}copy(t){return super.copy(t),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},Wo=class extends Mn{constructor(t=new U,e=new U){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=t,this.v2=e}getPoint(t,e=new U){let n=e;return t===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(t).add(this.v1)),n}getPointAt(t,e){return this.getPoint(t,e)}getTangent(t,e=new U){return e.subVectors(this.v2,this.v1).normalize()}getTangentAt(t,e){return this.getTangent(t,e)}copy(t){return super.copy(t),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},Xo=class extends Mn{constructor(t=new mt,e=new mt,n=new mt){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=t,this.v1=e,this.v2=n}getPoint(t,e=new mt){let n=e,s=this.v0,r=this.v1,o=this.v2;return n.set(sr(t,s.x,r.x,o.x),sr(t,s.y,r.y,o.y)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},wr=class extends Mn{constructor(t=new U,e=new U,n=new U){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=t,this.v1=e,this.v2=n}getPoint(t,e=new U){let n=e,s=this.v0,r=this.v1,o=this.v2;return n.set(sr(t,s.x,r.x,o.x),sr(t,s.y,r.y,o.y),sr(t,s.z,r.z,o.z)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},qo=class extends Mn{constructor(t=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=t}getPoint(t,e=new mt){let n=e,s=this.points,r=(s.length-1)*t,o=Math.floor(r),a=r-o,l=s[o===0?o:o-1],c=s[o],u=s[o>s.length-2?s.length-1:o+1],h=s[o>s.length-3?s.length-1:o+2];return n.set($h(a,l.x,c.x,u.x,h.x),$h(a,l.y,c.y,u.y,h.y)),n}copy(t){super.copy(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let s=t.points[e];this.points.push(s.clone())}return this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,n=this.points.length;e<n;e++){let s=this.points[e];t.points.push(s.toArray())}return t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let s=t.points[e];this.points.push(new mt().fromArray(s))}return this}},Ep=Object.freeze({__proto__:null,ArcCurve:ko,CatmullRomCurve3:As,CubicBezierCurve:Vo,CubicBezierCurve3:Ho,EllipseCurve:Sr,LineCurve:Go,LineCurve3:Wo,QuadraticBezierCurve:Xo,QuadraticBezierCurve3:wr,SplineCurve:qo});var Tr=class i extends zo{constructor(t=1,e=0){let n=(1+Math.sqrt(5))/2,s=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1],r=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(s,r,t,e),this.type="IcosahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new i(t.radius,t.detail)}},Ar=class i extends de{constructor(t=[new mt(0,-.5),new mt(.5,0),new mt(0,.5)],e=12,n=0,s=Math.PI*2){super(),this.type="LatheGeometry",this.parameters={points:t,segments:e,phiStart:n,phiLength:s},e=Math.floor(e),s=Xt(s,0,Math.PI*2);let r=[],o=[],a=[],l=[],c=[],u=1/e,h=new U,d=new mt,f=new U,g=new U,x=new U,m=0,p=0;for(let y=0;y<=t.length-1;y++)switch(y){case 0:m=t[y+1].x-t[y].x,p=t[y+1].y-t[y].y,f.x=p*1,f.y=-m,f.z=p*0,x.copy(f),f.normalize(),l.push(f.x,f.y,f.z);break;case t.length-1:l.push(x.x,x.y,x.z);break;default:m=t[y+1].x-t[y].x,p=t[y+1].y-t[y].y,f.x=p*1,f.y=-m,f.z=p*0,g.copy(f),f.x+=x.x,f.y+=x.y,f.z+=x.z,f.normalize(),l.push(f.x,f.y,f.z),x.copy(g)}for(let y=0;y<=e;y++){let M=n+y*u*s,_=Math.sin(M),S=Math.cos(M);for(let v=0;v<=t.length-1;v++){h.x=t[v].x*_,h.y=t[v].y,h.z=t[v].x*S,o.push(h.x,h.y,h.z),d.x=y/e,d.y=v/(t.length-1),a.push(d.x,d.y);let w=l[3*v+0]*_,A=l[3*v+1],b=l[3*v+0]*S;c.push(w,A,b)}}for(let y=0;y<e;y++)for(let M=0;M<t.length-1;M++){let _=M+y*t.length,S=_,v=_+t.length,w=_+t.length+1,A=_+1;r.push(S,v,A),r.push(w,A,v)}this.setIndex(r),this.setAttribute("position",new Jt(o,3)),this.setAttribute("uv",new Jt(a,2)),this.setAttribute("normal",new Jt(c,3))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.points,t.segments,t.phiStart,t.phiLength)}};var bn=class i extends de{constructor(t=1,e=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:n,heightSegments:s};let r=t/2,o=e/2,a=Math.floor(n),l=Math.floor(s),c=a+1,u=l+1,h=t/a,d=e/l,f=[],g=[],x=[],m=[];for(let p=0;p<u;p++){let y=p*d-o;for(let M=0;M<c;M++){let _=M*h-r;g.push(_,-y,0),x.push(0,0,1),m.push(M/a),m.push(1-p/l)}}for(let p=0;p<l;p++)for(let y=0;y<a;y++){let M=y+c*p,_=y+c*(p+1),S=y+1+c*(p+1),v=y+1+c*p;f.push(M,_,v),f.push(_,S,v)}this.setIndex(f),this.setAttribute("position",new Jt(g,3)),this.setAttribute("normal",new Jt(x,3)),this.setAttribute("uv",new Jt(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.widthSegments,t.heightSegments)}};var Hi=class i extends de{constructor(t=1,e=32,n=16,s=0,r=Math.PI*2,o=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:t,widthSegments:e,heightSegments:n,phiStart:s,phiLength:r,thetaStart:o,thetaLength:a},e=Math.max(3,Math.floor(e)),n=Math.max(2,Math.floor(n));let l=Math.min(o+a,Math.PI),c=0,u=[],h=new U,d=new U,f=[],g=[],x=[],m=[];for(let p=0;p<=n;p++){let y=[],M=p/n,_=0;p===0&&o===0?_=.5/e:p===n&&l===Math.PI&&(_=-.5/e);for(let S=0;S<=e;S++){let v=S/e;h.x=-t*Math.cos(s+v*r)*Math.sin(o+M*a),h.y=t*Math.cos(o+M*a),h.z=t*Math.sin(s+v*r)*Math.sin(o+M*a),g.push(h.x,h.y,h.z),d.copy(h).normalize(),x.push(d.x,d.y,d.z),m.push(v+_,1-M),y.push(c++)}u.push(y)}for(let p=0;p<n;p++)for(let y=0;y<e;y++){let M=u[p][y+1],_=u[p][y],S=u[p+1][y],v=u[p+1][y+1];(p!==0||o>0)&&f.push(M,_,v),(p!==n-1||l<Math.PI)&&f.push(_,S,v)}this.setIndex(f),this.setAttribute("position",new Jt(g,3)),this.setAttribute("normal",new Jt(x,3)),this.setAttribute("uv",new Jt(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}};var Mi=class i extends de{constructor(t=1,e=.4,n=12,s=48,r=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:t,tube:e,radialSegments:n,tubularSegments:s,arc:r},n=Math.floor(n),s=Math.floor(s);let o=[],a=[],l=[],c=[],u=new U,h=new U,d=new U;for(let f=0;f<=n;f++)for(let g=0;g<=s;g++){let x=g/s*r,m=f/n*Math.PI*2;h.x=(t+e*Math.cos(m))*Math.cos(x),h.y=(t+e*Math.cos(m))*Math.sin(x),h.z=e*Math.sin(m),a.push(h.x,h.y,h.z),u.x=t*Math.cos(x),u.y=t*Math.sin(x),d.subVectors(h,u).normalize(),l.push(d.x,d.y,d.z),c.push(g/s),c.push(f/n)}for(let f=1;f<=n;f++)for(let g=1;g<=s;g++){let x=(s+1)*f+g-1,m=(s+1)*(f-1)+g-1,p=(s+1)*(f-1)+g,y=(s+1)*f+g;o.push(x,m,y),o.push(m,p,y)}this.setIndex(o),this.setAttribute("position",new Jt(a,3)),this.setAttribute("normal",new Jt(l,3)),this.setAttribute("uv",new Jt(c,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radius,t.tube,t.radialSegments,t.tubularSegments,t.arc)}};var Er=class i extends de{constructor(t=new wr(new U(-1,-1,0),new U(-1,1,0),new U(1,1,0)),e=64,n=1,s=8,r=!1){super(),this.type="TubeGeometry",this.parameters={path:t,tubularSegments:e,radius:n,radialSegments:s,closed:r};let o=t.computeFrenetFrames(e,r);this.tangents=o.tangents,this.normals=o.normals,this.binormals=o.binormals;let a=new U,l=new U,c=new mt,u=new U,h=[],d=[],f=[],g=[];x(),this.setIndex(g),this.setAttribute("position",new Jt(h,3)),this.setAttribute("normal",new Jt(d,3)),this.setAttribute("uv",new Jt(f,2));function x(){for(let M=0;M<e;M++)m(M);m(r===!1?e:0),y(),p()}function m(M){u=t.getPointAt(M/e,u);let _=o.normals[M],S=o.binormals[M];for(let v=0;v<=s;v++){let w=v/s*Math.PI*2,A=Math.sin(w),b=-Math.cos(w);l.x=b*_.x+A*S.x,l.y=b*_.y+A*S.y,l.z=b*_.z+A*S.z,l.normalize(),d.push(l.x,l.y,l.z),a.x=u.x+n*l.x,a.y=u.y+n*l.y,a.z=u.z+n*l.z,h.push(a.x,a.y,a.z)}}function p(){for(let M=1;M<=e;M++)for(let _=1;_<=s;_++){let S=(s+1)*(M-1)+(_-1),v=(s+1)*M+(_-1),w=(s+1)*M+_,A=(s+1)*(M-1)+_;g.push(S,v,A),g.push(v,w,A)}}function y(){for(let M=0;M<=e;M++)for(let _=0;_<=s;_++)c.x=M/e,c.y=_/s,f.push(c.x,c.y)}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}toJSON(){let t=super.toJSON();return t.path=this.parameters.path.toJSON(),t}static fromJSON(t){return new i(new Ep[t.path.type]().fromJSON(t.path),t.tubularSegments,t.radius,t.radialSegments,t.closed)}};var Es=class extends oi{constructor(t){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new Ft(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Ft(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Sc,this.normalScale=new mt(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new un,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.defines={STANDARD:""},this.color.copy(t.color),this.roughness=t.roughness,this.metalness=t.metalness,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.roughnessMap=t.roughnessMap,this.metalnessMap=t.metalnessMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.envMapIntensity=t.envMapIntensity,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}},Gi=class extends Es{constructor(t){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:"",PHYSICAL:""},this.type="MeshPhysicalMaterial",this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new mt(1,1),this.clearcoatNormalMap=null,this.ior=1.5,Object.defineProperty(this,"reflectivity",{get:function(){return Xt(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(e){this.ior=(1+.4*e)/(1-.4*e)}}),this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessRange=[100,400],this.iridescenceThicknessMap=null,this.sheenColor=new Ft(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new Ft(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new Ft(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._dispersion=0,this._iridescence=0,this._sheen=0,this._transmission=0,this.setValues(t)}get anisotropy(){return this._anisotropy}set anisotropy(t){this._anisotropy>0!=t>0&&this.version++,this._anisotropy=t}get clearcoat(){return this._clearcoat}set clearcoat(t){this._clearcoat>0!=t>0&&this.version++,this._clearcoat=t}get iridescence(){return this._iridescence}set iridescence(t){this._iridescence>0!=t>0&&this.version++,this._iridescence=t}get dispersion(){return this._dispersion}set dispersion(t){this._dispersion>0!=t>0&&this.version++,this._dispersion=t}get sheen(){return this._sheen}set sheen(t){this._sheen>0!=t>0&&this.version++,this._sheen=t}get transmission(){return this._transmission}set transmission(t){this._transmission>0!=t>0&&this.version++,this._transmission=t}copy(t){return super.copy(t),this.defines={STANDARD:"",PHYSICAL:""},this.anisotropy=t.anisotropy,this.anisotropyRotation=t.anisotropyRotation,this.anisotropyMap=t.anisotropyMap,this.clearcoat=t.clearcoat,this.clearcoatMap=t.clearcoatMap,this.clearcoatRoughness=t.clearcoatRoughness,this.clearcoatRoughnessMap=t.clearcoatRoughnessMap,this.clearcoatNormalMap=t.clearcoatNormalMap,this.clearcoatNormalScale.copy(t.clearcoatNormalScale),this.dispersion=t.dispersion,this.ior=t.ior,this.iridescence=t.iridescence,this.iridescenceMap=t.iridescenceMap,this.iridescenceIOR=t.iridescenceIOR,this.iridescenceThicknessRange=[...t.iridescenceThicknessRange],this.iridescenceThicknessMap=t.iridescenceThicknessMap,this.sheen=t.sheen,this.sheenColor.copy(t.sheenColor),this.sheenColorMap=t.sheenColorMap,this.sheenRoughness=t.sheenRoughness,this.sheenRoughnessMap=t.sheenRoughnessMap,this.transmission=t.transmission,this.transmissionMap=t.transmissionMap,this.thickness=t.thickness,this.thicknessMap=t.thicknessMap,this.attenuationDistance=t.attenuationDistance,this.attenuationColor.copy(t.attenuationColor),this.specularIntensity=t.specularIntensity,this.specularIntensityMap=t.specularIntensityMap,this.specularColor.copy(t.specularColor),this.specularColorMap=t.specularColorMap,this}};var Yo=class extends oi{constructor(t){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=Cu,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}},Zo=class extends oi{constructor(t){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}};function Eo(i,t){return!i||i.constructor===t?i:typeof t.BYTES_PER_ELEMENT=="number"?new t(i):Array.prototype.slice.call(i)}function Cp(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}var Wi=class{constructor(t,e,n,s){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,s=e[n],r=e[n-1];n:{t:{let o;e:{i:if(!(t<s)){for(let a=n+2;;){if(s===void 0){if(t<r)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(r=s,s=e[++n],t<s)break t}o=e.length;break e}if(!(t>=r)){let a=e[1];t<a&&(n=2,r=a);for(let l=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(s=r,r=e[--n-1],t>=r)break t}o=n,n=0;break e}break n}for(;n<o;){let a=n+o>>>1;t<e[a]?o=a:n=a+1}if(s=e[n],r=e[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,s)}return this.interpolate_(n,r,t,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=t*s;for(let o=0;o!==s;++o)e[o]=n[r+o];return e}interpolate_(){throw new Error("call to abstract method")}intervalChanged_(){}},$o=class extends Wi{constructor(t,e,n,s){super(t,e,n,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Ql,endingEnd:Ql}}intervalChanged_(t,e,n){let s=this.parameterPositions,r=t-2,o=t+1,a=s[r],l=s[o];if(a===void 0)switch(this.getSettings_().endingStart){case tc:r=t,a=2*e-n;break;case ec:r=s.length-2,a=e+s[r]-s[r+1];break;default:r=t,a=n}if(l===void 0)switch(this.getSettings_().endingEnd){case tc:o=t,l=2*n-e;break;case ec:o=1,l=n+s[1]-s[0];break;default:o=t-1,l=e}let c=(n-e)*.5,u=this.valueSize;this._weightPrev=c/(e-a),this._weightNext=c/(l-n),this._offsetPrev=r*u,this._offsetNext=o*u}interpolate_(t,e,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=t*a,c=l-a,u=this._offsetPrev,h=this._offsetNext,d=this._weightPrev,f=this._weightNext,g=(n-e)/(s-e),x=g*g,m=x*g,p=-d*m+2*d*x-d*g,y=(1+d)*m+(-1.5-2*d)*x+(-.5+d)*g+1,M=(-1-f)*m+(1.5+f)*x+.5*g,_=f*m-f*x;for(let S=0;S!==a;++S)r[S]=p*o[u+S]+y*o[c+S]+M*o[l+S]+_*o[h+S];return r}},Jo=class extends Wi{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t,e,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=t*a,c=l-a,u=(n-e)/(s-e),h=1-u;for(let d=0;d!==a;++d)r[d]=o[c+d]*h+o[l+d]*u;return r}},Ko=class extends Wi{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t){return this.copySampleValue_(t-1)}},fn=class{constructor(t,e,n,s){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=Eo(e,this.TimeBufferType),this.values=Eo(n,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:Eo(t.times,Array),values:Eo(t.values,Array)};let s=t.getInterpolation();s!==t.DefaultInterpolation&&(n.interpolation=s)}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new Ko(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new Jo(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new $o(this.times,this.values,this.getValueSize(),t)}setInterpolation(t){let e;switch(t){case or:e=this.InterpolantFactoryMethodDiscrete;break;case Lo:e=this.InterpolantFactoryMethodLinear;break;case Co:e=this.InterpolantFactoryMethodSmooth;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return console.warn("THREE.KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return or;case this.InterpolantFactoryMethodLinear:return Lo;case this.InterpolantFactoryMethodSmooth:return Co}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,s=e.length;n!==s;++n)e[n]+=t}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,s=e.length;n!==s;++n)e[n]*=t}return this}trim(t,e){let n=this.times,s=n.length,r=0,o=s-1;for(;r!==s&&n[r]<t;)++r;for(;o!==-1&&n[o]>e;)--o;if(++o,r!==0||o!==s){r>=o&&(o=Math.max(o,1),r=o-1);let a=this.getValueSize();this.times=n.slice(r,o),this.values=this.values.slice(r*a,o*a)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(console.error("THREE.KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,s=this.values,r=n.length;r===0&&(console.error("THREE.KeyframeTrack: Track is empty.",this),t=!1);let o=null;for(let a=0;a!==r;a++){let l=n[a];if(typeof l=="number"&&isNaN(l)){console.error("THREE.KeyframeTrack: Time is not a valid number.",this,a,l),t=!1;break}if(o!==null&&o>l){console.error("THREE.KeyframeTrack: Out of order keys.",this,a,l,o),t=!1;break}o=l}if(s!==void 0&&Cp(s))for(let a=0,l=s.length;a!==l;++a){let c=s[a];if(isNaN(c)){console.error("THREE.KeyframeTrack: Value is not a valid number.",this,a,c),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),s=this.getInterpolation()===Co,r=t.length-1,o=1;for(let a=1;a<r;++a){let l=!1,c=t[a],u=t[a+1];if(c!==u&&(a!==1||c!==t[0]))if(s)l=!0;else{let h=a*n,d=h-n,f=h+n;for(let g=0;g!==n;++g){let x=e[h+g];if(x!==e[d+g]||x!==e[f+g]){l=!0;break}}}if(l){if(a!==o){t[o]=t[a];let h=a*n,d=o*n;for(let f=0;f!==n;++f)e[d+f]=e[h+f]}++o}}if(r>0){t[o]=t[r];for(let a=r*n,l=o*n,c=0;c!==n;++c)e[l+c]=e[a+c];++o}return o!==t.length?(this.times=t.slice(0,o),this.values=e.slice(0,o*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,s=new n(this.name,t,e);return s.createInterpolant=this.createInterpolant,s}};fn.prototype.ValueTypeName="";fn.prototype.TimeBufferType=Float32Array;fn.prototype.ValueBufferType=Float32Array;fn.prototype.DefaultInterpolation=Lo;var bi=class extends fn{constructor(t,e,n){super(t,e,n)}};bi.prototype.ValueTypeName="bool";bi.prototype.ValueBufferType=Array;bi.prototype.DefaultInterpolation=or;bi.prototype.InterpolantFactoryMethodLinear=void 0;bi.prototype.InterpolantFactoryMethodSmooth=void 0;var jo=class extends fn{constructor(t,e,n,s){super(t,e,n,s)}};jo.prototype.ValueTypeName="color";var Qo=class extends fn{constructor(t,e,n,s){super(t,e,n,s)}};Qo.prototype.ValueTypeName="number";var ta=class extends Wi{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t,e,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=(n-e)/(s-e),c=t*a;for(let u=c+a;c!==u;c+=4)vn.slerpFlat(r,0,o,c-a,o,c,l);return r}},Cr=class extends fn{constructor(t,e,n,s){super(t,e,n,s)}InterpolantFactoryMethodLinear(t){return new ta(this.times,this.values,this.getValueSize(),t)}};Cr.prototype.ValueTypeName="quaternion";Cr.prototype.InterpolantFactoryMethodSmooth=void 0;var Si=class extends fn{constructor(t,e,n){super(t,e,n)}};Si.prototype.ValueTypeName="string";Si.prototype.ValueBufferType=Array;Si.prototype.DefaultInterpolation=or;Si.prototype.InterpolantFactoryMethodLinear=void 0;Si.prototype.InterpolantFactoryMethodSmooth=void 0;var ea=class extends fn{constructor(t,e,n,s){super(t,e,n,s)}};ea.prototype.ValueTypeName="vector";var _s={enabled:!1,files:{},add:function(i,t){this.enabled!==!1&&(this.files[i]=t)},get:function(i){if(this.enabled!==!1)return this.files[i]},remove:function(i){delete this.files[i]},clear:function(){this.files={}}},na=class{constructor(t,e,n){let s=this,r=!1,o=0,a=0,l,c=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this.abortController=new AbortController,this.itemStart=function(u){a++,r===!1&&s.onStart!==void 0&&s.onStart(u,o,a),r=!0},this.itemEnd=function(u){o++,s.onProgress!==void 0&&s.onProgress(u,o,a),o===a&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(u){s.onError!==void 0&&s.onError(u)},this.resolveURL=function(u){return l?l(u):u},this.setURLModifier=function(u){return l=u,this},this.addHandler=function(u,h){return c.push(u,h),this},this.removeHandler=function(u){let h=c.indexOf(u);return h!==-1&&c.splice(h,2),this},this.getHandler=function(u){for(let h=0,d=c.length;h<d;h+=2){let f=c[h],g=c[h+1];if(f.global&&(f.lastIndex=0),f.test(u))return g}return null},this.abort=function(){return this.abortController.abort(),this.abortController=new AbortController,this}}},Hu=new na,wi=class{constructor(t){this.manager=t!==void 0?t:Hu,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(t,e){let n=this;return new Promise(function(s,r){n.load(t,s,e,r)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}abort(){return this}};wi.DEFAULT_MATERIAL_NAME="__DEFAULT";var ti={},rc=class extends Error{constructor(t,e){super(t),this.response=e}},ia=class extends wi{constructor(t){super(t),this.mimeType="",this.responseType="",this._abortController=new AbortController}load(t,e,n,s){t===void 0&&(t=""),this.path!==void 0&&(t=this.path+t),t=this.manager.resolveURL(t);let r=_s.get(`file:${t}`);if(r!==void 0)return this.manager.itemStart(t),setTimeout(()=>{e&&e(r),this.manager.itemEnd(t)},0),r;if(ti[t]!==void 0){ti[t].push({onLoad:e,onProgress:n,onError:s});return}ti[t]=[],ti[t].push({onLoad:e,onProgress:n,onError:s});let o=new Request(t,{headers:new Headers(this.requestHeader),credentials:this.withCredentials?"include":"same-origin",signal:typeof AbortSignal.any=="function"?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal}),a=this.mimeType,l=this.responseType;fetch(o).then(c=>{if(c.status===200||c.status===0){if(c.status===0&&console.warn("THREE.FileLoader: HTTP Status 0 received."),typeof ReadableStream>"u"||c.body===void 0||c.body.getReader===void 0)return c;let u=ti[t],h=c.body.getReader(),d=c.headers.get("X-File-Size")||c.headers.get("Content-Length"),f=d?parseInt(d):0,g=f!==0,x=0,m=new ReadableStream({start(p){y();function y(){h.read().then(({done:M,value:_})=>{if(M)p.close();else{x+=_.byteLength;let S=new ProgressEvent("progress",{lengthComputable:g,loaded:x,total:f});for(let v=0,w=u.length;v<w;v++){let A=u[v];A.onProgress&&A.onProgress(S)}p.enqueue(_),y()}},M=>{p.error(M)})}}});return new Response(m)}else throw new rc(`fetch for "${c.url}" responded with ${c.status}: ${c.statusText}`,c)}).then(c=>{switch(l){case"arraybuffer":return c.arrayBuffer();case"blob":return c.blob();case"document":return c.text().then(u=>new DOMParser().parseFromString(u,a));case"json":return c.json();default:if(a==="")return c.text();{let h=/charset="?([^;"\s]*)"?/i.exec(a),d=h&&h[1]?h[1].toLowerCase():void 0,f=new TextDecoder(d);return c.arrayBuffer().then(g=>f.decode(g))}}}).then(c=>{_s.add(`file:${t}`,c);let u=ti[t];delete ti[t];for(let h=0,d=u.length;h<d;h++){let f=u[h];f.onLoad&&f.onLoad(c)}}).catch(c=>{let u=ti[t];if(u===void 0)throw this.manager.itemError(t),c;delete ti[t];for(let h=0,d=u.length;h<d;h++){let f=u[h];f.onError&&f.onError(c)}this.manager.itemError(t)}).finally(()=>{this.manager.itemEnd(t)}),this.manager.itemStart(t)}setResponseType(t){return this.responseType=t,this}setMimeType(t){return this.mimeType=t,this}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}};var ms=new WeakMap,sa=class extends wi{constructor(t){super(t)}load(t,e,n,s){this.path!==void 0&&(t=this.path+t),t=this.manager.resolveURL(t);let r=this,o=_s.get(`image:${t}`);if(o!==void 0){if(o.complete===!0)r.manager.itemStart(t),setTimeout(function(){e&&e(o),r.manager.itemEnd(t)},0);else{let h=ms.get(o);h===void 0&&(h=[],ms.set(o,h)),h.push({onLoad:e,onError:s})}return o}let a=ys("img");function l(){u(),e&&e(this);let h=ms.get(this)||[];for(let d=0;d<h.length;d++){let f=h[d];f.onLoad&&f.onLoad(this)}ms.delete(this),r.manager.itemEnd(t)}function c(h){u(),s&&s(h),_s.remove(`image:${t}`);let d=ms.get(this)||[];for(let f=0;f<d.length;f++){let g=d[f];g.onError&&g.onError(h)}ms.delete(this),r.manager.itemError(t),r.manager.itemEnd(t)}function u(){a.removeEventListener("load",l,!1),a.removeEventListener("error",c,!1)}return a.addEventListener("load",l,!1),a.addEventListener("error",c,!1),t.slice(0,5)!=="data:"&&this.crossOrigin!==void 0&&(a.crossOrigin=this.crossOrigin),_s.add(`image:${t}`,a),r.manager.itemStart(t),a.src=t,a}};var Rr=class extends wi{constructor(t){super(t)}load(t,e,n,s){let r=this,o=new _r,a=new ia(this.manager);return a.setResponseType("arraybuffer"),a.setRequestHeader(this.requestHeader),a.setPath(this.path),a.setWithCredentials(r.withCredentials),a.load(t,function(l){let c;try{c=r.parse(l)}catch(u){if(s!==void 0)s(u);else{console.error(u);return}}c.image!==void 0?o.image=c.image:c.data!==void 0&&(o.image.width=c.width,o.image.height=c.height,o.image.data=c.data),o.wrapS=c.wrapS!==void 0?c.wrapS:On,o.wrapT=c.wrapT!==void 0?c.wrapT:On,o.magFilter=c.magFilter!==void 0?c.magFilter:we,o.minFilter=c.minFilter!==void 0?c.minFilter:we,o.anisotropy=c.anisotropy!==void 0?c.anisotropy:1,c.colorSpace!==void 0&&(o.colorSpace=c.colorSpace),c.flipY!==void 0&&(o.flipY=c.flipY),c.format!==void 0&&(o.format=c.format),c.type!==void 0&&(o.type=c.type),c.mipmaps!==void 0&&(o.mipmaps=c.mipmaps,o.minFilter=ci),c.mipmapCount===1&&(o.minFilter=we),c.generateMipmaps!==void 0&&(o.generateMipmaps=c.generateMipmaps),o.needsUpdate=!0,e&&e(o,c)},n,s),o}},Ir=class extends wi{constructor(t){super(t)}load(t,e,n,s){let r=new Xe,o=new sa(this.manager);return o.setCrossOrigin(this.crossOrigin),o.setPath(this.path),o.load(t,function(a){r.image=a,r.needsUpdate=!0,e!==void 0&&e(r)},n,s),r}},Xi=class extends Le{constructor(t,e=1){super(),this.isLight=!0,this.type="Light",this.color=new Ft(t),this.intensity=e}dispose(){}copy(t,e){return super.copy(t,e),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){let e=super.toJSON(t);return e.object.color=this.color.getHex(),e.object.intensity=this.intensity,this.groundColor!==void 0&&(e.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(e.object.distance=this.distance),this.angle!==void 0&&(e.object.angle=this.angle),this.decay!==void 0&&(e.object.decay=this.decay),this.penumbra!==void 0&&(e.object.penumbra=this.penumbra),this.shadow!==void 0&&(e.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(e.object.target=this.target.uuid),e}},Pr=class extends Xi{constructor(t,e,n){super(t,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Le.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Ft(e)}copy(t,e){return super.copy(t,e),this.groundColor.copy(t.groundColor),this}},Kl=new jt,Jh=new U,Kh=new U,Lr=class{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new mt(512,512),this.mapType=Dn,this.map=null,this.mapPass=null,this.matrix=new jt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Ts,this._frameExtents=new mt(1,1),this._viewportCount=1,this._viewports=[new Kt(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(t){let e=this.camera,n=this.matrix;Jh.setFromMatrixPosition(t.matrixWorld),e.position.copy(Jh),Kh.setFromMatrixPosition(t.target.matrixWorld),e.lookAt(Kh),e.updateMatrixWorld(),Kl.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),this._frustum.setFromProjectionMatrix(Kl,e.coordinateSystem,e.reversedDepth),e.reversedDepth?n.set(.5,0,0,.5,0,.5,0,.5,0,0,1,0,0,0,0,1):n.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),n.multiply(Kl)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.autoUpdate=t.autoUpdate,this.needsUpdate=t.needsUpdate,this.normalBias=t.normalBias,this.blurSamples=t.blurSamples,this.mapSize.copy(t.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){let t={};return this.intensity!==1&&(t.intensity=this.intensity),this.bias!==0&&(t.bias=this.bias),this.normalBias!==0&&(t.normalBias=this.normalBias),this.radius!==1&&(t.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(t.mapSize=this.mapSize.toArray()),t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}},oc=class extends Lr{constructor(){super(new ze(50,1,.5,500)),this.isSpotLightShadow=!0,this.focus=1,this.aspect=1}updateMatrices(t){let e=this.camera,n=zi*2*t.angle*this.focus,s=this.mapSize.width/this.mapSize.height*this.aspect,r=t.distance||e.far;(n!==e.fov||s!==e.aspect||r!==e.far)&&(e.fov=n,e.aspect=s,e.far=r,e.updateProjectionMatrix()),super.updateMatrices(t)}copy(t){return super.copy(t),this.focus=t.focus,this}},Dr=class extends Xi{constructor(t,e,n=0,s=Math.PI/3,r=0,o=2){super(t,e),this.isSpotLight=!0,this.type="SpotLight",this.position.copy(Le.DEFAULT_UP),this.updateMatrix(),this.target=new Le,this.distance=n,this.angle=s,this.penumbra=r,this.decay=o,this.map=null,this.shadow=new oc}get power(){return this.intensity*Math.PI}set power(t){this.intensity=t/Math.PI}dispose(){this.shadow.dispose()}copy(t,e){return super.copy(t,e),this.distance=t.distance,this.angle=t.angle,this.penumbra=t.penumbra,this.decay=t.decay,this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}},jh=new jt,er=new U,jl=new U,ac=class extends Lr{constructor(){super(new ze(90,1,.5,500)),this.isPointLightShadow=!0,this._frameExtents=new mt(4,2),this._viewportCount=6,this._viewports=[new Kt(2,1,1,1),new Kt(0,1,1,1),new Kt(3,1,1,1),new Kt(1,1,1,1),new Kt(3,0,1,1),new Kt(1,0,1,1)],this._cubeDirections=[new U(1,0,0),new U(-1,0,0),new U(0,0,1),new U(0,0,-1),new U(0,1,0),new U(0,-1,0)],this._cubeUps=[new U(0,1,0),new U(0,1,0),new U(0,1,0),new U(0,1,0),new U(0,0,1),new U(0,0,-1)]}updateMatrices(t,e=0){let n=this.camera,s=this.matrix,r=t.distance||n.far;r!==n.far&&(n.far=r,n.updateProjectionMatrix()),er.setFromMatrixPosition(t.matrixWorld),n.position.copy(er),jl.copy(n.position),jl.add(this._cubeDirections[e]),n.up.copy(this._cubeUps[e]),n.lookAt(jl),n.updateMatrixWorld(),s.makeTranslation(-er.x,-er.y,-er.z),jh.multiplyMatrices(n.projectionMatrix,n.matrixWorldInverse),this._frustum.setFromProjectionMatrix(jh,n.coordinateSystem,n.reversedDepth)}},Ur=class extends Xi{constructor(t,e,n=0,s=2){super(t,e),this.isPointLight=!0,this.type="PointLight",this.distance=n,this.decay=s,this.shadow=new ac}get power(){return this.intensity*4*Math.PI}set power(t){this.intensity=t/(4*Math.PI)}dispose(){this.shadow.dispose()}copy(t,e){return super.copy(t,e),this.distance=t.distance,this.decay=t.decay,this.shadow=t.shadow.clone(),this}},Ln=class extends pr{constructor(t=-1,e=1,n=1,s=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=n,this.bottom=s,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,n,s,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=n-t,o=n+t,a=s+e,l=s-e;if(this.view!==null&&this.view.enabled){let c=(this.right-this.left)/this.view.fullWidth/this.zoom,u=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,o=r+c*this.view.width,a-=u*this.view.offsetY,l=a-u*this.view.height}this.projectionMatrix.makeOrthographic(r,o,a,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}},lc=class extends Lr{constructor(){super(new Ln(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},Nr=class extends Xi{constructor(t,e){super(t,e),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Le.DEFAULT_UP),this.updateMatrix(),this.target=new Le,this.shadow=new lc}dispose(){this.shadow.dispose()}copy(t){return super.copy(t),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}};var ra=class extends ze{constructor(t=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=t}};var Pc="\\[\\]\\.:\\/",Rp=new RegExp("["+Pc+"]","g"),Lc="[^"+Pc+"]",Ip="[^"+Pc.replace("\\.","")+"]",Pp=/((?:WC+[\/:])*)/.source.replace("WC",Lc),Lp=/(WCOD+)?/.source.replace("WCOD",Ip),Dp=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Lc),Up=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Lc),Np=new RegExp("^"+Pp+Lp+Dp+Up+"$"),Fp=["material","materials","bones","map"],cc=class{constructor(t,e,n){let s=n||_e.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,s)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,s=this._bindings[n];s!==void 0&&s.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=n.length;s!==r;++s)n[s].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},_e=class i{constructor(t,e,n){this.path=e,this.parsedPath=n||i.parseTrackName(e),this.node=i.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new i.Composite(t,e,n):new i(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(Rp,"")}static parseTrackName(t){let e=Np.exec(t);if(e===null)throw new Error("PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},s=n.nodeName&&n.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=n.nodeName.substring(s+1);Fp.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,s),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(r){for(let o=0;o<r.length;o++){let a=r[o];if(a.name===e||a.uuid===e)return a;let l=n(a.children);if(l)return l}return null},s=n(t.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)t[e++]=n[s]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,s=e.propertyName,r=e.propertyIndex;if(t||(t=i.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){console.warn("THREE.PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let c=e.objectIndex;switch(n){case"materials":if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){console.error("THREE.PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){console.error("THREE.PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let u=0;u<t.length;u++)if(t[u].name===c){c=u;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){console.error("THREE.PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){console.error("THREE.PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(c!==void 0){if(t[c]===void 0){console.error("THREE.PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[c]}}let o=t[s];if(o===void 0){let c=e.nodeName;console.error("THREE.PropertyBinding: Trying to update property for track: "+c+"."+s+" but it wasn't found.",t);return}let a=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?a=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!t.geometry){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[r]!==void 0&&(r=t.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=r}else o.fromArray!==void 0&&o.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(l=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=s;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};_e.Composite=cc;_e.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};_e.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};_e.prototype.GetterByBindingType=[_e.prototype._getValue_direct,_e.prototype._getValue_array,_e.prototype._getValue_arrayElement,_e.prototype._getValue_toArray];_e.prototype.SetterByBindingTypeAndVersioning=[[_e.prototype._setValue_direct,_e.prototype._setValue_direct_setNeedsUpdate,_e.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[_e.prototype._setValue_array,_e.prototype._setValue_array_setNeedsUpdate,_e.prototype._setValue_array_setMatrixWorldNeedsUpdate],[_e.prototype._setValue_arrayElement,_e.prototype._setValue_arrayElement_setNeedsUpdate,_e.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[_e.prototype._setValue_fromArray,_e.prototype._setValue_fromArray_setNeedsUpdate,_e.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var Z1=new Float32Array(1);function Dc(i,t,e,n){let s=Op(n);switch(e){case yc:return i*t;case ya:return i*t/s.components*s.byteLength;case Ma:return i*t/s.components*s.byteLength;case bc:return i*t*2/s.components*s.byteLength;case ba:return i*t*2/s.components*s.byteLength;case Mc:return i*t*3/s.components*s.byteLength;case Sn:return i*t*4/s.components*s.byteLength;case Sa:return i*t*4/s.components*s.byteLength;case Br:case zr:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case kr:case Vr:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case Ta:case Ea:return Math.max(i,16)*Math.max(t,8)/4;case wa:case Aa:return Math.max(i,8)*Math.max(t,8)/2;case Ca:case Ra:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case Ia:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case Pa:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case La:return Math.floor((i+4)/5)*Math.floor((t+3)/4)*16;case Da:return Math.floor((i+4)/5)*Math.floor((t+4)/5)*16;case Ua:return Math.floor((i+5)/6)*Math.floor((t+4)/5)*16;case Na:return Math.floor((i+5)/6)*Math.floor((t+5)/6)*16;case Fa:return Math.floor((i+7)/8)*Math.floor((t+4)/5)*16;case Oa:return Math.floor((i+7)/8)*Math.floor((t+5)/6)*16;case Ba:return Math.floor((i+7)/8)*Math.floor((t+7)/8)*16;case za:return Math.floor((i+9)/10)*Math.floor((t+4)/5)*16;case ka:return Math.floor((i+9)/10)*Math.floor((t+5)/6)*16;case Va:return Math.floor((i+9)/10)*Math.floor((t+7)/8)*16;case Ha:return Math.floor((i+9)/10)*Math.floor((t+9)/10)*16;case Ga:return Math.floor((i+11)/12)*Math.floor((t+9)/10)*16;case Wa:return Math.floor((i+11)/12)*Math.floor((t+11)/12)*16;case Xa:case qa:case Ya:return Math.ceil(i/4)*Math.ceil(t/4)*16;case Za:case $a:return Math.ceil(i/4)*Math.ceil(t/4)*8;case Ja:case Ka:return Math.ceil(i/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function Op(i){switch(i){case Dn:case gc:return{byteLength:1,components:1};case Rs:case xc:case qe:return{byteLength:2,components:1};case _a:case va:return{byteLength:2,components:4};case Vn:case xa:case je:return{byteLength:4,components:1};case _c:case vc:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${i}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"180"}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="180");/**
 * @license
 * Copyright 2010-2025 Three.js Authors
 * SPDX-License-Identifier: MIT
 */function df(){let i=null,t=!1,e=null,n=null;function s(r,o){e(r,o),n=i.requestAnimationFrame(s)}return{start:function(){t!==!0&&e!==null&&(n=i.requestAnimationFrame(s),t=!0)},stop:function(){i.cancelAnimationFrame(n),t=!1},setAnimationLoop:function(r){e=r},setContext:function(r){i=r}}}function Wp(i){let t=new WeakMap;function e(a,l){let c=a.array,u=a.usage,h=c.byteLength,d=i.createBuffer();i.bindBuffer(l,d),i.bufferData(l,c,u),a.onUploadCallback();let f;if(c instanceof Float32Array)f=i.FLOAT;else if(typeof Float16Array<"u"&&c instanceof Float16Array)f=i.HALF_FLOAT;else if(c instanceof Uint16Array)a.isFloat16BufferAttribute?f=i.HALF_FLOAT:f=i.UNSIGNED_SHORT;else if(c instanceof Int16Array)f=i.SHORT;else if(c instanceof Uint32Array)f=i.UNSIGNED_INT;else if(c instanceof Int32Array)f=i.INT;else if(c instanceof Int8Array)f=i.BYTE;else if(c instanceof Uint8Array)f=i.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)f=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:d,type:f,bytesPerElement:c.BYTES_PER_ELEMENT,version:a.version,size:h}}function n(a,l,c){let u=l.array,h=l.updateRanges;if(i.bindBuffer(c,a),h.length===0)i.bufferSubData(c,0,u);else{h.sort((f,g)=>f.start-g.start);let d=0;for(let f=1;f<h.length;f++){let g=h[d],x=h[f];x.start<=g.start+g.count+1?g.count=Math.max(g.count,x.start+x.count-g.start):(++d,h[d]=x)}h.length=d+1;for(let f=0,g=h.length;f<g;f++){let x=h[f];i.bufferSubData(c,x.start*u.BYTES_PER_ELEMENT,u,x.start,x.count)}l.clearUpdateRanges()}l.onUploadCallback()}function s(a){return a.isInterleavedBufferAttribute&&(a=a.data),t.get(a)}function r(a){a.isInterleavedBufferAttribute&&(a=a.data);let l=t.get(a);l&&(i.deleteBuffer(l.buffer),t.delete(a))}function o(a,l){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){let u=t.get(a);(!u||u.version<a.version)&&t.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}let c=t.get(a);if(c===void 0)t.set(a,e(a,l));else if(c.version<a.version){if(c.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,a,l),c.version=a.version}}return{get:s,remove:r,update:o}}var Xp=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,qp=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,Yp=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Zp=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,$p=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Jp=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Kp=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,jp=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Qp=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec3 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;
	}
#endif`,tm=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,em=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,nm=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,im=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,sm=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,rm=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,om=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,am=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,lm=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,cm=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,hm=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,um=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,fm=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,dm=`#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif
#ifdef USE_BATCHING_COLOR
	vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );
	vColor.xyz *= batchingColor.xyz;
#endif`,pm=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,mm=`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,gm=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`,xm=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,_m=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,vm=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,ym=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Mm="gl_FragColor = linearToOutputTexel( gl_FragColor );",bm=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Sm=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`,wm=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,Tm=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,Am=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Em=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,Cm=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Rm=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Im=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Pm=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Lm=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,Dm=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Um=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Nm=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Fm=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`,Om=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,Bm=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,zm=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,km=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Vm=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Hm=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,Gm=`struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,Wm=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,Xm=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,qm=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Ym=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Zm=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,$m=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Jm=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Km=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,jm=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Qm=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,t0=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,e0=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,n0=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,i0=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,s0=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,r0=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,o0=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,a0=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,l0=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,c0=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,h0=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,u0=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,f0=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,d0=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,p0=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,m0=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,g0=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,x0=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,_0=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,v0=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`,y0=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,M0=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,b0=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,S0=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,w0=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,T0=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,A0=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		float depth = unpackRGBAToDepth( texture2D( depths, uv ) );
		#ifdef USE_REVERSED_DEPTH_BUFFER
			return step( depth, compare );
		#else
			return step( compare, depth );
		#endif
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow( sampler2D shadow, vec2 uv, float compare ) {
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		#ifdef USE_REVERSED_DEPTH_BUFFER
			float hard_shadow = step( distribution.x, compare );
		#else
			float hard_shadow = step( compare, distribution.x );
		#endif
		if ( hard_shadow != 1.0 ) {
			float distance = compare - distribution.x;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		
		float lightToPositionLength = length( lightToPosition );
		if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {
			float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
			#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
				vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
				shadow = (
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
				) * ( 1.0 / 9.0 );
			#else
				shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
			#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
#endif`,E0=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,C0=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,R0=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,I0=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,P0=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,L0=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,D0=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,U0=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,N0=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,F0=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,O0=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,B0=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,z0=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,k0=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,V0=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,H0=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,G0=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,W0=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,X0=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,q0=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Y0=`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Z0=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,$0=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,J0=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,K0=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,j0=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,Q0=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`,tg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,eg=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,ng=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,ig=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,sg=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,rg=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,og=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,ag=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,lg=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,cg=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,hg=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,ug=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,fg=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,dg=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,pg=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,mg=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,gg=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,xg=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,_g=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,vg=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,yg=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Mg=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,bg=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Sg=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,zt={alphahash_fragment:Xp,alphahash_pars_fragment:qp,alphamap_fragment:Yp,alphamap_pars_fragment:Zp,alphatest_fragment:$p,alphatest_pars_fragment:Jp,aomap_fragment:Kp,aomap_pars_fragment:jp,batching_pars_vertex:Qp,batching_vertex:tm,begin_vertex:em,beginnormal_vertex:nm,bsdfs:im,iridescence_fragment:sm,bumpmap_pars_fragment:rm,clipping_planes_fragment:om,clipping_planes_pars_fragment:am,clipping_planes_pars_vertex:lm,clipping_planes_vertex:cm,color_fragment:hm,color_pars_fragment:um,color_pars_vertex:fm,color_vertex:dm,common:pm,cube_uv_reflection_fragment:mm,defaultnormal_vertex:gm,displacementmap_pars_vertex:xm,displacementmap_vertex:_m,emissivemap_fragment:vm,emissivemap_pars_fragment:ym,colorspace_fragment:Mm,colorspace_pars_fragment:bm,envmap_fragment:Sm,envmap_common_pars_fragment:wm,envmap_pars_fragment:Tm,envmap_pars_vertex:Am,envmap_physical_pars_fragment:Om,envmap_vertex:Em,fog_vertex:Cm,fog_pars_vertex:Rm,fog_fragment:Im,fog_pars_fragment:Pm,gradientmap_pars_fragment:Lm,lightmap_pars_fragment:Dm,lights_lambert_fragment:Um,lights_lambert_pars_fragment:Nm,lights_pars_begin:Fm,lights_toon_fragment:Bm,lights_toon_pars_fragment:zm,lights_phong_fragment:km,lights_phong_pars_fragment:Vm,lights_physical_fragment:Hm,lights_physical_pars_fragment:Gm,lights_fragment_begin:Wm,lights_fragment_maps:Xm,lights_fragment_end:qm,logdepthbuf_fragment:Ym,logdepthbuf_pars_fragment:Zm,logdepthbuf_pars_vertex:$m,logdepthbuf_vertex:Jm,map_fragment:Km,map_pars_fragment:jm,map_particle_fragment:Qm,map_particle_pars_fragment:t0,metalnessmap_fragment:e0,metalnessmap_pars_fragment:n0,morphinstance_vertex:i0,morphcolor_vertex:s0,morphnormal_vertex:r0,morphtarget_pars_vertex:o0,morphtarget_vertex:a0,normal_fragment_begin:l0,normal_fragment_maps:c0,normal_pars_fragment:h0,normal_pars_vertex:u0,normal_vertex:f0,normalmap_pars_fragment:d0,clearcoat_normal_fragment_begin:p0,clearcoat_normal_fragment_maps:m0,clearcoat_pars_fragment:g0,iridescence_pars_fragment:x0,opaque_fragment:_0,packing:v0,premultiplied_alpha_fragment:y0,project_vertex:M0,dithering_fragment:b0,dithering_pars_fragment:S0,roughnessmap_fragment:w0,roughnessmap_pars_fragment:T0,shadowmap_pars_fragment:A0,shadowmap_pars_vertex:E0,shadowmap_vertex:C0,shadowmask_pars_fragment:R0,skinbase_vertex:I0,skinning_pars_vertex:P0,skinning_vertex:L0,skinnormal_vertex:D0,specularmap_fragment:U0,specularmap_pars_fragment:N0,tonemapping_fragment:F0,tonemapping_pars_fragment:O0,transmission_fragment:B0,transmission_pars_fragment:z0,uv_pars_fragment:k0,uv_pars_vertex:V0,uv_vertex:H0,worldpos_vertex:G0,background_vert:W0,background_frag:X0,backgroundCube_vert:q0,backgroundCube_frag:Y0,cube_vert:Z0,cube_frag:$0,depth_vert:J0,depth_frag:K0,distanceRGBA_vert:j0,distanceRGBA_frag:Q0,equirect_vert:tg,equirect_frag:eg,linedashed_vert:ng,linedashed_frag:ig,meshbasic_vert:sg,meshbasic_frag:rg,meshlambert_vert:og,meshlambert_frag:ag,meshmatcap_vert:lg,meshmatcap_frag:cg,meshnormal_vert:hg,meshnormal_frag:ug,meshphong_vert:fg,meshphong_frag:dg,meshphysical_vert:pg,meshphysical_frag:mg,meshtoon_vert:gg,meshtoon_frag:xg,points_vert:_g,points_frag:vg,shadow_vert:yg,shadow_frag:Mg,sprite_vert:bg,sprite_frag:Sg},ut={common:{diffuse:{value:new Ft(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Gt},alphaMap:{value:null},alphaMapTransform:{value:new Gt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Gt}},envmap:{envMap:{value:null},envMapRotation:{value:new Gt},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Gt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Gt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Gt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Gt},normalScale:{value:new mt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Gt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Gt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Gt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Gt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Ft(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new Ft(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Gt},alphaTest:{value:0},uvTransform:{value:new Gt}},sprite:{diffuse:{value:new Ft(16777215)},opacity:{value:1},center:{value:new mt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Gt},alphaMap:{value:null},alphaMapTransform:{value:new Gt},alphaTest:{value:0}}},Hn={basic:{uniforms:Ye([ut.common,ut.specularmap,ut.envmap,ut.aomap,ut.lightmap,ut.fog]),vertexShader:zt.meshbasic_vert,fragmentShader:zt.meshbasic_frag},lambert:{uniforms:Ye([ut.common,ut.specularmap,ut.envmap,ut.aomap,ut.lightmap,ut.emissivemap,ut.bumpmap,ut.normalmap,ut.displacementmap,ut.fog,ut.lights,{emissive:{value:new Ft(0)}}]),vertexShader:zt.meshlambert_vert,fragmentShader:zt.meshlambert_frag},phong:{uniforms:Ye([ut.common,ut.specularmap,ut.envmap,ut.aomap,ut.lightmap,ut.emissivemap,ut.bumpmap,ut.normalmap,ut.displacementmap,ut.fog,ut.lights,{emissive:{value:new Ft(0)},specular:{value:new Ft(1118481)},shininess:{value:30}}]),vertexShader:zt.meshphong_vert,fragmentShader:zt.meshphong_frag},standard:{uniforms:Ye([ut.common,ut.envmap,ut.aomap,ut.lightmap,ut.emissivemap,ut.bumpmap,ut.normalmap,ut.displacementmap,ut.roughnessmap,ut.metalnessmap,ut.fog,ut.lights,{emissive:{value:new Ft(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:zt.meshphysical_vert,fragmentShader:zt.meshphysical_frag},toon:{uniforms:Ye([ut.common,ut.aomap,ut.lightmap,ut.emissivemap,ut.bumpmap,ut.normalmap,ut.displacementmap,ut.gradientmap,ut.fog,ut.lights,{emissive:{value:new Ft(0)}}]),vertexShader:zt.meshtoon_vert,fragmentShader:zt.meshtoon_frag},matcap:{uniforms:Ye([ut.common,ut.bumpmap,ut.normalmap,ut.displacementmap,ut.fog,{matcap:{value:null}}]),vertexShader:zt.meshmatcap_vert,fragmentShader:zt.meshmatcap_frag},points:{uniforms:Ye([ut.points,ut.fog]),vertexShader:zt.points_vert,fragmentShader:zt.points_frag},dashed:{uniforms:Ye([ut.common,ut.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:zt.linedashed_vert,fragmentShader:zt.linedashed_frag},depth:{uniforms:Ye([ut.common,ut.displacementmap]),vertexShader:zt.depth_vert,fragmentShader:zt.depth_frag},normal:{uniforms:Ye([ut.common,ut.bumpmap,ut.normalmap,ut.displacementmap,{opacity:{value:1}}]),vertexShader:zt.meshnormal_vert,fragmentShader:zt.meshnormal_frag},sprite:{uniforms:Ye([ut.sprite,ut.fog]),vertexShader:zt.sprite_vert,fragmentShader:zt.sprite_frag},background:{uniforms:{uvTransform:{value:new Gt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:zt.background_vert,fragmentShader:zt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Gt}},vertexShader:zt.backgroundCube_vert,fragmentShader:zt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:zt.cube_vert,fragmentShader:zt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:zt.equirect_vert,fragmentShader:zt.equirect_frag},distanceRGBA:{uniforms:Ye([ut.common,ut.displacementmap,{referencePosition:{value:new U},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:zt.distanceRGBA_vert,fragmentShader:zt.distanceRGBA_frag},shadow:{uniforms:Ye([ut.lights,ut.fog,{color:{value:new Ft(0)},opacity:{value:1}}]),vertexShader:zt.shadow_vert,fragmentShader:zt.shadow_frag}};Hn.physical={uniforms:Ye([Hn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Gt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Gt},clearcoatNormalScale:{value:new mt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Gt},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Gt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Gt},sheen:{value:0},sheenColor:{value:new Ft(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Gt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Gt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Gt},transmissionSamplerSize:{value:new mt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Gt},attenuationDistance:{value:0},attenuationColor:{value:new Ft(0)},specularColor:{value:new Ft(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Gt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Gt},anisotropyVector:{value:new mt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Gt}}]),vertexShader:zt.meshphysical_vert,fragmentShader:zt.meshphysical_frag};var ja={r:0,b:0,g:0},$i=new un,wg=new jt;function Tg(i,t,e,n,s,r,o){let a=new Ft(0),l=r===!0?0:1,c,u,h=null,d=0,f=null;function g(M){let _=M.isScene===!0?M.background:null;return _&&_.isTexture&&(_=(M.backgroundBlurriness>0?e:t).get(_)),_}function x(M){let _=!1,S=g(M);S===null?p(a,l):S&&S.isColor&&(p(S,1),_=!0);let v=i.xr.getEnvironmentBlendMode();v==="additive"?n.buffers.color.setClear(0,0,0,1,o):v==="alpha-blend"&&n.buffers.color.setClear(0,0,0,0,o),(i.autoClear||_)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function m(M,_){let S=g(_);S&&(S.isCubeTexture||S.mapping===Fr)?(u===void 0&&(u=new Te(new yn(1,1,1),new ge({name:"BackgroundCubeMaterial",uniforms:Zi(Hn.backgroundCube.uniforms),vertexShader:Hn.backgroundCube.vertexShader,fragmentShader:Hn.backgroundCube.fragmentShader,side:De,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),u.geometry.deleteAttribute("normal"),u.geometry.deleteAttribute("uv"),u.onBeforeRender=function(v,w,A){this.matrixWorld.copyPosition(A.matrixWorld)},Object.defineProperty(u.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),s.update(u)),$i.copy(_.backgroundRotation),$i.x*=-1,$i.y*=-1,$i.z*=-1,S.isCubeTexture&&S.isRenderTargetTexture===!1&&($i.y*=-1,$i.z*=-1),u.material.uniforms.envMap.value=S,u.material.uniforms.flipEnvMap.value=S.isCubeTexture&&S.isRenderTargetTexture===!1?-1:1,u.material.uniforms.backgroundBlurriness.value=_.backgroundBlurriness,u.material.uniforms.backgroundIntensity.value=_.backgroundIntensity,u.material.uniforms.backgroundRotation.value.setFromMatrix4(wg.makeRotationFromEuler($i)),u.material.toneMapped=te.getTransfer(S.colorSpace)!==oe,(h!==S||d!==S.version||f!==i.toneMapping)&&(u.material.needsUpdate=!0,h=S,d=S.version,f=i.toneMapping),u.layers.enableAll(),M.unshift(u,u.geometry,u.material,0,0,null)):S&&S.isTexture&&(c===void 0&&(c=new Te(new bn(2,2),new ge({name:"BackgroundMaterial",uniforms:Zi(Hn.background.uniforms),vertexShader:Hn.background.vertexShader,fragmentShader:Hn.background.fragmentShader,side:ii,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),s.update(c)),c.material.uniforms.t2D.value=S,c.material.uniforms.backgroundIntensity.value=_.backgroundIntensity,c.material.toneMapped=te.getTransfer(S.colorSpace)!==oe,S.matrixAutoUpdate===!0&&S.updateMatrix(),c.material.uniforms.uvTransform.value.copy(S.matrix),(h!==S||d!==S.version||f!==i.toneMapping)&&(c.material.needsUpdate=!0,h=S,d=S.version,f=i.toneMapping),c.layers.enableAll(),M.unshift(c,c.geometry,c.material,0,0,null))}function p(M,_){M.getRGB(ja,Rc(i)),n.buffers.color.setClear(ja.r,ja.g,ja.b,_,o)}function y(){u!==void 0&&(u.geometry.dispose(),u.material.dispose(),u=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return a},setClearColor:function(M,_=1){a.set(M),l=_,p(a,l)},getClearAlpha:function(){return l},setClearAlpha:function(M){l=M,p(a,l)},render:x,addToRenderList:m,dispose:y}}function Ag(i,t){let e=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=d(null),r=s,o=!1;function a(T,C,I,L,D){let O=!1,N=h(L,I,C);r!==N&&(r=N,c(r.object)),O=f(T,L,I,D),O&&g(T,L,I,D),D!==null&&t.update(D,i.ELEMENT_ARRAY_BUFFER),(O||o)&&(o=!1,_(T,C,I,L),D!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,t.get(D).buffer))}function l(){return i.createVertexArray()}function c(T){return i.bindVertexArray(T)}function u(T){return i.deleteVertexArray(T)}function h(T,C,I){let L=I.wireframe===!0,D=n[T.id];D===void 0&&(D={},n[T.id]=D);let O=D[C.id];O===void 0&&(O={},D[C.id]=O);let N=O[L];return N===void 0&&(N=d(l()),O[L]=N),N}function d(T){let C=[],I=[],L=[];for(let D=0;D<e;D++)C[D]=0,I[D]=0,L[D]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:C,enabledAttributes:I,attributeDivisors:L,object:T,attributes:{},index:null}}function f(T,C,I,L){let D=r.attributes,O=C.attributes,N=0,G=I.getAttributes();for(let V in G)if(G[V].location>=0){let Z=D[V],it=O[V];if(it===void 0&&(V==="instanceMatrix"&&T.instanceMatrix&&(it=T.instanceMatrix),V==="instanceColor"&&T.instanceColor&&(it=T.instanceColor)),Z===void 0||Z.attribute!==it||it&&Z.data!==it.data)return!0;N++}return r.attributesNum!==N||r.index!==L}function g(T,C,I,L){let D={},O=C.attributes,N=0,G=I.getAttributes();for(let V in G)if(G[V].location>=0){let Z=O[V];Z===void 0&&(V==="instanceMatrix"&&T.instanceMatrix&&(Z=T.instanceMatrix),V==="instanceColor"&&T.instanceColor&&(Z=T.instanceColor));let it={};it.attribute=Z,Z&&Z.data&&(it.data=Z.data),D[V]=it,N++}r.attributes=D,r.attributesNum=N,r.index=L}function x(){let T=r.newAttributes;for(let C=0,I=T.length;C<I;C++)T[C]=0}function m(T){p(T,0)}function p(T,C){let I=r.newAttributes,L=r.enabledAttributes,D=r.attributeDivisors;I[T]=1,L[T]===0&&(i.enableVertexAttribArray(T),L[T]=1),D[T]!==C&&(i.vertexAttribDivisor(T,C),D[T]=C)}function y(){let T=r.newAttributes,C=r.enabledAttributes;for(let I=0,L=C.length;I<L;I++)C[I]!==T[I]&&(i.disableVertexAttribArray(I),C[I]=0)}function M(T,C,I,L,D,O,N){N===!0?i.vertexAttribIPointer(T,C,I,D,O):i.vertexAttribPointer(T,C,I,L,D,O)}function _(T,C,I,L){x();let D=L.attributes,O=I.getAttributes(),N=C.defaultAttributeValues;for(let G in O){let V=O[G];if(V.location>=0){let q=D[G];if(q===void 0&&(G==="instanceMatrix"&&T.instanceMatrix&&(q=T.instanceMatrix),G==="instanceColor"&&T.instanceColor&&(q=T.instanceColor)),q!==void 0){let Z=q.normalized,it=q.itemSize,xt=t.get(q);if(xt===void 0)continue;let Bt=xt.buffer,ee=xt.type,Zt=xt.bytesPerElement,$=ee===i.INT||ee===i.UNSIGNED_INT||q.gpuType===xa;if(q.isInterleavedBufferAttribute){let et=q.data,ht=et.stride,Dt=q.offset;if(et.isInstancedInterleavedBuffer){for(let St=0;St<V.locationSize;St++)p(V.location+St,et.meshPerAttribute);T.isInstancedMesh!==!0&&L._maxInstanceCount===void 0&&(L._maxInstanceCount=et.meshPerAttribute*et.count)}else for(let St=0;St<V.locationSize;St++)m(V.location+St);i.bindBuffer(i.ARRAY_BUFFER,Bt);for(let St=0;St<V.locationSize;St++)M(V.location+St,it/V.locationSize,ee,Z,ht*Zt,(Dt+it/V.locationSize*St)*Zt,$)}else{if(q.isInstancedBufferAttribute){for(let et=0;et<V.locationSize;et++)p(V.location+et,q.meshPerAttribute);T.isInstancedMesh!==!0&&L._maxInstanceCount===void 0&&(L._maxInstanceCount=q.meshPerAttribute*q.count)}else for(let et=0;et<V.locationSize;et++)m(V.location+et);i.bindBuffer(i.ARRAY_BUFFER,Bt);for(let et=0;et<V.locationSize;et++)M(V.location+et,it/V.locationSize,ee,Z,it*Zt,it/V.locationSize*et*Zt,$)}}else if(N!==void 0){let Z=N[G];if(Z!==void 0)switch(Z.length){case 2:i.vertexAttrib2fv(V.location,Z);break;case 3:i.vertexAttrib3fv(V.location,Z);break;case 4:i.vertexAttrib4fv(V.location,Z);break;default:i.vertexAttrib1fv(V.location,Z)}}}}y()}function S(){A();for(let T in n){let C=n[T];for(let I in C){let L=C[I];for(let D in L)u(L[D].object),delete L[D];delete C[I]}delete n[T]}}function v(T){if(n[T.id]===void 0)return;let C=n[T.id];for(let I in C){let L=C[I];for(let D in L)u(L[D].object),delete L[D];delete C[I]}delete n[T.id]}function w(T){for(let C in n){let I=n[C];if(I[T.id]===void 0)continue;let L=I[T.id];for(let D in L)u(L[D].object),delete L[D];delete I[T.id]}}function A(){b(),o=!0,r!==s&&(r=s,c(r.object))}function b(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:a,reset:A,resetDefaultState:b,dispose:S,releaseStatesOfGeometry:v,releaseStatesOfProgram:w,initAttributes:x,enableAttribute:m,disableUnusedAttributes:y}}function Eg(i,t,e){let n;function s(c){n=c}function r(c,u){i.drawArrays(n,c,u),e.update(u,n,1)}function o(c,u,h){h!==0&&(i.drawArraysInstanced(n,c,u,h),e.update(u,n,h))}function a(c,u,h){if(h===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,c,0,u,0,h);let f=0;for(let g=0;g<h;g++)f+=u[g];e.update(f,n,1)}function l(c,u,h,d){if(h===0)return;let f=t.get("WEBGL_multi_draw");if(f===null)for(let g=0;g<c.length;g++)o(c[g],u[g],d[g]);else{f.multiDrawArraysInstancedWEBGL(n,c,0,u,0,d,0,h);let g=0;for(let x=0;x<h;x++)g+=u[x]*d[x];e.update(g,n,1)}}this.setMode=s,this.render=r,this.renderInstances=o,this.renderMultiDraw=a,this.renderMultiDrawInstances=l}function Cg(i,t,e,n){let s;function r(){if(s!==void 0)return s;if(t.has("EXT_texture_filter_anisotropic")===!0){let w=t.get("EXT_texture_filter_anisotropic");s=i.getParameter(w.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function o(w){return!(w!==Sn&&n.convert(w)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(w){let A=w===qe&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(w!==Dn&&n.convert(w)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE)&&w!==je&&!A)}function l(w){if(w==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";w="mediump"}return w==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=e.precision!==void 0?e.precision:"highp",u=l(c);u!==c&&(console.warn("THREE.WebGLRenderer:",c,"not supported, using",u,"instead."),c=u);let h=e.logarithmicDepthBuffer===!0,d=e.reversedDepthBuffer===!0&&t.has("EXT_clip_control"),f=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),g=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),x=i.getParameter(i.MAX_TEXTURE_SIZE),m=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),p=i.getParameter(i.MAX_VERTEX_ATTRIBS),y=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),M=i.getParameter(i.MAX_VARYING_VECTORS),_=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),S=g>0,v=i.getParameter(i.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:o,textureTypeReadable:a,precision:c,logarithmicDepthBuffer:h,reversedDepthBuffer:d,maxTextures:f,maxVertexTextures:g,maxTextureSize:x,maxCubemapSize:m,maxAttributes:p,maxVertexUniforms:y,maxVaryings:M,maxFragmentUniforms:_,vertexTextures:S,maxSamples:v}}function Rg(i){let t=this,e=null,n=0,s=!1,r=!1,o=new Fn,a=new Gt,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(h,d){let f=h.length!==0||d||n!==0||s;return s=d,n=h.length,f},this.beginShadows=function(){r=!0,u(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(h,d){e=u(h,d,0)},this.setState=function(h,d,f){let g=h.clippingPlanes,x=h.clipIntersection,m=h.clipShadows,p=i.get(h);if(!s||g===null||g.length===0||r&&!m)r?u(null):c();else{let y=r?0:n,M=y*4,_=p.clippingState||null;l.value=_,_=u(g,d,M,f);for(let S=0;S!==M;++S)_[S]=e[S];p.clippingState=_,this.numIntersection=x?this.numPlanes:0,this.numPlanes+=y}};function c(){l.value!==e&&(l.value=e,l.needsUpdate=n>0),t.numPlanes=n,t.numIntersection=0}function u(h,d,f,g){let x=h!==null?h.length:0,m=null;if(x!==0){if(m=l.value,g!==!0||m===null){let p=f+x*4,y=d.matrixWorldInverse;a.getNormalMatrix(y),(m===null||m.length<p)&&(m=new Float32Array(p));for(let M=0,_=f;M!==x;++M,_+=4)o.copy(h[M]).applyMatrix4(y,a),o.normal.toArray(m,_),m[_+3]=o.constant}l.value=m,l.needsUpdate=!0}return t.numPlanes=x,t.numIntersection=0,m}}function Ig(i){let t=new WeakMap;function e(o,a){return a===Cs?o.mapping=qi:a===ma&&(o.mapping=Yi),o}function n(o){if(o&&o.isTexture){let a=o.mapping;if(a===Cs||a===ma)if(t.has(o)){let l=t.get(o).texture;return e(l,o.mapping)}else{let l=o.image;if(l&&l.height>0){let c=new Oo(l.height);return c.fromEquirectangularTexture(i,o),t.set(o,c),o.addEventListener("dispose",s),e(c.texture,o.mapping)}else return null}}return o}function s(o){let a=o.target;a.removeEventListener("dispose",s);let l=t.get(a);l!==void 0&&(t.delete(a),l.dispose())}function r(){t=new WeakMap}return{get:n,dispose:r}}var Us=4,Gu=[.125,.215,.35,.446,.526,.582],ji=20,Uc=new Ln,Wu=new Ft,Nc=null,Fc=0,Oc=0,Bc=!1,Ki=(1+Math.sqrt(5))/2,Ds=1/Ki,Xu=[new U(-Ki,Ds,0),new U(Ki,Ds,0),new U(-Ds,0,Ki),new U(Ds,0,Ki),new U(0,Ki,-Ds),new U(0,Ki,Ds),new U(-1,1,-1),new U(1,1,-1),new U(-1,1,1),new U(1,1,1)],Pg=new U,el=class{constructor(t){this._renderer=t,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(t,e=0,n=.1,s=100,r={}){let{size:o=256,position:a=Pg}=r;Nc=this._renderer.getRenderTarget(),Fc=this._renderer.getActiveCubeFace(),Oc=this._renderer.getActiveMipmapLevel(),Bc=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(o);let l=this._allocateTargets();return l.depthBuffer=!0,this._sceneToCubeUV(t,n,s,l,a),e>0&&this._blur(l,0,0,e),this._applyPMREM(l),this._cleanup(l),l}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Zu(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Yu(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(t){this._lodMax=Math.floor(Math.log2(t)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let t=0;t<this._lodPlanes.length;t++)this._lodPlanes[t].dispose()}_cleanup(t){this._renderer.setRenderTarget(Nc,Fc,Oc),this._renderer.xr.enabled=Bc,t.scissorTest=!1,Qa(t,0,0,t.width,t.height)}_fromTexture(t,e){t.mapping===qi||t.mapping===Yi?this._setSize(t.image.length===0?16:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4),Nc=this._renderer.getRenderTarget(),Fc=this._renderer.getActiveCubeFace(),Oc=this._renderer.getActiveMipmapLevel(),Bc=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let n=e||this._allocateTargets();return this._textureToCubeUV(t,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){let t=3*Math.max(this._cubeSize,112),e=4*this._cubeSize,n={magFilter:we,minFilter:we,generateMipmaps:!1,type:qe,format:Sn,colorSpace:si,depthBuffer:!1},s=qu(t,e,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==t||this._pingPongRenderTarget.height!==e){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=qu(t,e,n);let{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=Lg(r)),this._blurMaterial=Dg(r,t,e)}return s}_compileMaterial(t){let e=new Te(this._lodPlanes[0],t);this._renderer.compile(e,Uc)}_sceneToCubeUV(t,e,n,s,r){let l=new ze(90,1,e,n),c=[1,-1,1,1,1,1],u=[1,1,1,-1,-1,-1],h=this._renderer,d=h.autoClear,f=h.toneMapping;h.getClearColor(Wu),h.toneMapping=li,h.autoClear=!1,h.state.buffers.depth.getReversed()&&(h.setRenderTarget(s),h.clearDepth(),h.setRenderTarget(null));let x=new ki({name:"PMREM.Background",side:De,depthWrite:!1,depthTest:!1}),m=new Te(new yn,x),p=!1,y=t.background;y?y.isColor&&(x.color.copy(y),t.background=null,p=!0):(x.color.copy(Wu),p=!0);for(let M=0;M<6;M++){let _=M%3;_===0?(l.up.set(0,c[M],0),l.position.set(r.x,r.y,r.z),l.lookAt(r.x+u[M],r.y,r.z)):_===1?(l.up.set(0,0,c[M]),l.position.set(r.x,r.y,r.z),l.lookAt(r.x,r.y+u[M],r.z)):(l.up.set(0,c[M],0),l.position.set(r.x,r.y,r.z),l.lookAt(r.x,r.y,r.z+u[M]));let S=this._cubeSize;Qa(s,_*S,M>2?S:0,S,S),h.setRenderTarget(s),p&&h.render(m,l),h.render(t,l)}m.geometry.dispose(),m.material.dispose(),h.toneMapping=f,h.autoClear=d,t.background=y}_textureToCubeUV(t,e){let n=this._renderer,s=t.mapping===qi||t.mapping===Yi;s?(this._cubemapMaterial===null&&(this._cubemapMaterial=Zu()),this._cubemapMaterial.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Yu());let r=s?this._cubemapMaterial:this._equirectMaterial,o=new Te(this._lodPlanes[0],r),a=r.uniforms;a.envMap.value=t;let l=this._cubeSize;Qa(e,0,0,3*l,2*l),n.setRenderTarget(e),n.render(o,Uc)}_applyPMREM(t){let e=this._renderer,n=e.autoClear;e.autoClear=!1;let s=this._lodPlanes.length;for(let r=1;r<s;r++){let o=Math.sqrt(this._sigmas[r]*this._sigmas[r]-this._sigmas[r-1]*this._sigmas[r-1]),a=Xu[(s-r-1)%Xu.length];this._blur(t,r-1,r,o,a)}e.autoClear=n}_blur(t,e,n,s,r){let o=this._pingPongRenderTarget;this._halfBlur(t,o,e,n,s,"latitudinal",r),this._halfBlur(o,t,n,n,s,"longitudinal",r)}_halfBlur(t,e,n,s,r,o,a){let l=this._renderer,c=this._blurMaterial;o!=="latitudinal"&&o!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");let u=3,h=new Te(this._lodPlanes[s],c),d=c.uniforms,f=this._sizeLods[n]-1,g=isFinite(r)?Math.PI/(2*f):2*Math.PI/(2*ji-1),x=r/g,m=isFinite(r)?1+Math.floor(u*x):ji;m>ji&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${m} samples when the maximum is set to ${ji}`);let p=[],y=0;for(let w=0;w<ji;++w){let A=w/x,b=Math.exp(-A*A/2);p.push(b),w===0?y+=b:w<m&&(y+=2*b)}for(let w=0;w<p.length;w++)p[w]=p[w]/y;d.envMap.value=t.texture,d.samples.value=m,d.weights.value=p,d.latitudinal.value=o==="latitudinal",a&&(d.poleAxis.value=a);let{_lodMax:M}=this;d.dTheta.value=g,d.mipInt.value=M-n;let _=this._sizeLods[s],S=3*_*(s>M-Us?s-M+Us:0),v=4*(this._cubeSize-_);Qa(e,S,v,3*_,2*_),l.setRenderTarget(e),l.render(h,Uc)}};function Lg(i){let t=[],e=[],n=[],s=i,r=i-Us+1+Gu.length;for(let o=0;o<r;o++){let a=Math.pow(2,s);e.push(a);let l=1/a;o>i-Us?l=Gu[o-i+Us-1]:o===0&&(l=0),n.push(l);let c=1/(a-2),u=-c,h=1+c,d=[u,u,h,u,h,h,u,u,h,h,u,h],f=6,g=6,x=3,m=2,p=1,y=new Float32Array(x*g*f),M=new Float32Array(m*g*f),_=new Float32Array(p*g*f);for(let v=0;v<f;v++){let w=v%3*2/3-1,A=v>2?0:-1,b=[w,A,0,w+2/3,A,0,w+2/3,A+1,0,w,A,0,w+2/3,A+1,0,w,A+1,0];y.set(b,x*g*v),M.set(d,m*g*v);let T=[v,v,v,v,v,v];_.set(T,p*g*v)}let S=new de;S.setAttribute("position",new fe(y,x)),S.setAttribute("uv",new fe(M,m)),S.setAttribute("faceIndex",new fe(_,p)),t.push(S),s>Us&&s--}return{lodPlanes:t,sizeLods:e,sigmas:n}}function qu(i,t,e){let n=new Ke(i,t,e);return n.texture.mapping=Fr,n.texture.name="PMREM.cubeUv",n.scissorTest=!0,n}function Qa(i,t,e,n,s){i.viewport.set(t,e,n,s),i.scissor.set(t,e,n,s)}function Dg(i,t,e){let n=new Float32Array(ji),s=new U(0,1,0);return new ge({name:"SphericalGaussianBlur",defines:{n:ji,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/e,CUBEUV_MAX_MIP:`${i}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:n},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:s}},vertexShader:Zc(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:ai,depthTest:!1,depthWrite:!1})}function Yu(){return new ge({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:Zc(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:ai,depthTest:!1,depthWrite:!1})}function Zu(){return new ge({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Zc(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:ai,depthTest:!1,depthWrite:!1})}function Zc(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}function Ug(i){let t=new WeakMap,e=null;function n(a){if(a&&a.isTexture){let l=a.mapping,c=l===Cs||l===ma,u=l===qi||l===Yi;if(c||u){let h=t.get(a),d=h!==void 0?h.texture.pmremVersion:0;if(a.isRenderTargetTexture&&a.pmremVersion!==d)return e===null&&(e=new el(i)),h=c?e.fromEquirectangular(a,h):e.fromCubemap(a,h),h.texture.pmremVersion=a.pmremVersion,t.set(a,h),h.texture;if(h!==void 0)return h.texture;{let f=a.image;return c&&f&&f.height>0||u&&f&&s(f)?(e===null&&(e=new el(i)),h=c?e.fromEquirectangular(a):e.fromCubemap(a),h.texture.pmremVersion=a.pmremVersion,t.set(a,h),a.addEventListener("dispose",r),h.texture):null}}}return a}function s(a){let l=0,c=6;for(let u=0;u<c;u++)a[u]!==void 0&&l++;return l===c}function r(a){let l=a.target;l.removeEventListener("dispose",r);let c=t.get(l);c!==void 0&&(t.delete(l),c.dispose())}function o(){t=new WeakMap,e!==null&&(e.dispose(),e=null)}return{get:n,dispose:o}}function Ng(i){let t={};function e(n){if(t[n]!==void 0)return t[n];let s;switch(n){case"WEBGL_depth_texture":s=i.getExtension("WEBGL_depth_texture")||i.getExtension("MOZ_WEBGL_depth_texture")||i.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":s=i.getExtension("EXT_texture_filter_anisotropic")||i.getExtension("MOZ_EXT_texture_filter_anisotropic")||i.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":s=i.getExtension("WEBGL_compressed_texture_s3tc")||i.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":s=i.getExtension("WEBGL_compressed_texture_pvrtc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:s=i.getExtension(n)}return t[n]=s,s}return{has:function(n){return e(n)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(n){let s=e(n);return s===null&&Ms("THREE.WebGLRenderer: "+n+" extension not supported."),s}}}function Fg(i,t,e,n){let s={},r=new WeakMap;function o(h){let d=h.target;d.index!==null&&t.remove(d.index);for(let g in d.attributes)t.remove(d.attributes[g]);d.removeEventListener("dispose",o),delete s[d.id];let f=r.get(d);f&&(t.remove(f),r.delete(d)),n.releaseStatesOfGeometry(d),d.isInstancedBufferGeometry===!0&&delete d._maxInstanceCount,e.memory.geometries--}function a(h,d){return s[d.id]===!0||(d.addEventListener("dispose",o),s[d.id]=!0,e.memory.geometries++),d}function l(h){let d=h.attributes;for(let f in d)t.update(d[f],i.ARRAY_BUFFER)}function c(h){let d=[],f=h.index,g=h.attributes.position,x=0;if(f!==null){let y=f.array;x=f.version;for(let M=0,_=y.length;M<_;M+=3){let S=y[M+0],v=y[M+1],w=y[M+2];d.push(S,v,v,w,w,S)}}else if(g!==void 0){let y=g.array;x=g.version;for(let M=0,_=y.length/3-1;M<_;M+=3){let S=M+0,v=M+1,w=M+2;d.push(S,v,v,w,w,S)}}else return;let m=new(Cc(d)?dr:fr)(d,1);m.version=x;let p=r.get(h);p&&t.remove(p),r.set(h,m)}function u(h){let d=r.get(h);if(d){let f=h.index;f!==null&&d.version<f.version&&c(h)}else c(h);return r.get(h)}return{get:a,update:l,getWireframeAttribute:u}}function Og(i,t,e){let n;function s(d){n=d}let r,o;function a(d){r=d.type,o=d.bytesPerElement}function l(d,f){i.drawElements(n,f,r,d*o),e.update(f,n,1)}function c(d,f,g){g!==0&&(i.drawElementsInstanced(n,f,r,d*o,g),e.update(f,n,g))}function u(d,f,g){if(g===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,f,0,r,d,0,g);let m=0;for(let p=0;p<g;p++)m+=f[p];e.update(m,n,1)}function h(d,f,g,x){if(g===0)return;let m=t.get("WEBGL_multi_draw");if(m===null)for(let p=0;p<d.length;p++)c(d[p]/o,f[p],x[p]);else{m.multiDrawElementsInstancedWEBGL(n,f,0,r,d,0,x,0,g);let p=0;for(let y=0;y<g;y++)p+=f[y]*x[y];e.update(p,n,1)}}this.setMode=s,this.setIndex=a,this.render=l,this.renderInstances=c,this.renderMultiDraw=u,this.renderMultiDrawInstances=h}function Bg(i){let t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,o,a){switch(e.calls++,o){case i.TRIANGLES:e.triangles+=a*(r/3);break;case i.LINES:e.lines+=a*(r/2);break;case i.LINE_STRIP:e.lines+=a*(r-1);break;case i.LINE_LOOP:e.lines+=a*r;break;case i.POINTS:e.points+=a*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",o);break}}function s(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:s,update:n}}function zg(i,t,e){let n=new WeakMap,s=new Kt;function r(o,a,l){let c=o.morphTargetInfluences,u=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,h=u!==void 0?u.length:0,d=n.get(a);if(d===void 0||d.count!==h){let b=function(){w.dispose(),n.delete(a),a.removeEventListener("dispose",b)};d!==void 0&&d.texture.dispose();let f=a.morphAttributes.position!==void 0,g=a.morphAttributes.normal!==void 0,x=a.morphAttributes.color!==void 0,m=a.morphAttributes.position||[],p=a.morphAttributes.normal||[],y=a.morphAttributes.color||[],M=0;f===!0&&(M=1),g===!0&&(M=2),x===!0&&(M=3);let _=a.attributes.position.count*M,S=1;_>t.maxTextureSize&&(S=Math.ceil(_/t.maxTextureSize),_=t.maxTextureSize);let v=new Float32Array(_*S*4*h),w=new cr(v,_,S,h);w.type=je,w.needsUpdate=!0;let A=M*4;for(let T=0;T<h;T++){let C=m[T],I=p[T],L=y[T],D=_*S*4*T;for(let O=0;O<C.count;O++){let N=O*A;f===!0&&(s.fromBufferAttribute(C,O),v[D+N+0]=s.x,v[D+N+1]=s.y,v[D+N+2]=s.z,v[D+N+3]=0),g===!0&&(s.fromBufferAttribute(I,O),v[D+N+4]=s.x,v[D+N+5]=s.y,v[D+N+6]=s.z,v[D+N+7]=0),x===!0&&(s.fromBufferAttribute(L,O),v[D+N+8]=s.x,v[D+N+9]=s.y,v[D+N+10]=s.z,v[D+N+11]=L.itemSize===4?s.w:1)}}d={count:h,texture:w,size:new mt(_,S)},n.set(a,d),a.addEventListener("dispose",b)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)l.getUniforms().setValue(i,"morphTexture",o.morphTexture,e);else{let f=0;for(let x=0;x<c.length;x++)f+=c[x];let g=a.morphTargetsRelative?1:1-f;l.getUniforms().setValue(i,"morphTargetBaseInfluence",g),l.getUniforms().setValue(i,"morphTargetInfluences",c)}l.getUniforms().setValue(i,"morphTargetsTexture",d.texture,e),l.getUniforms().setValue(i,"morphTargetsTextureSize",d.size)}return{update:r}}function kg(i,t,e,n){let s=new WeakMap;function r(l){let c=n.render.frame,u=l.geometry,h=t.get(l,u);if(s.get(h)!==c&&(t.update(h),s.set(h,c)),l.isInstancedMesh&&(l.hasEventListener("dispose",a)===!1&&l.addEventListener("dispose",a),s.get(l)!==c&&(e.update(l.instanceMatrix,i.ARRAY_BUFFER),l.instanceColor!==null&&e.update(l.instanceColor,i.ARRAY_BUFFER),s.set(l,c))),l.isSkinnedMesh){let d=l.skeleton;s.get(d)!==c&&(d.update(),s.set(d,c))}return h}function o(){s=new WeakMap}function a(l){let c=l.target;c.removeEventListener("dispose",a),e.remove(c.instanceMatrix),c.instanceColor!==null&&e.remove(c.instanceColor)}return{update:r,dispose:o}}var pf=new Xe,$u=new Vi(1,1),mf=new cr,gf=new No,xf=new mr,Ju=[],Ku=[],ju=new Float32Array(16),Qu=new Float32Array(9),tf=new Float32Array(4);function Fs(i,t,e){let n=i[0];if(n<=0||n>0)return i;let s=t*e,r=Ju[s];if(r===void 0&&(r=new Float32Array(s),Ju[s]=r),t!==0){n.toArray(r,0);for(let o=1,a=0;o!==t;++o)a+=e,i[o].toArray(r,a)}return r}function Ue(i,t){if(i.length!==t.length)return!1;for(let e=0,n=i.length;e<n;e++)if(i[e]!==t[e])return!1;return!0}function Ne(i,t){for(let e=0,n=t.length;e<n;e++)i[e]=t[e]}function il(i,t){let e=Ku[t];e===void 0&&(e=new Int32Array(t),Ku[t]=e);for(let n=0;n!==t;++n)e[n]=i.allocateTextureUnit();return e}function Vg(i,t){let e=this.cache;e[0]!==t&&(i.uniform1f(this.addr,t),e[0]=t)}function Hg(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Ue(e,t))return;i.uniform2fv(this.addr,t),Ne(e,t)}}function Gg(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(i.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(Ue(e,t))return;i.uniform3fv(this.addr,t),Ne(e,t)}}function Wg(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Ue(e,t))return;i.uniform4fv(this.addr,t),Ne(e,t)}}function Xg(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Ue(e,t))return;i.uniformMatrix2fv(this.addr,!1,t),Ne(e,t)}else{if(Ue(e,n))return;tf.set(n),i.uniformMatrix2fv(this.addr,!1,tf),Ne(e,n)}}function qg(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Ue(e,t))return;i.uniformMatrix3fv(this.addr,!1,t),Ne(e,t)}else{if(Ue(e,n))return;Qu.set(n),i.uniformMatrix3fv(this.addr,!1,Qu),Ne(e,n)}}function Yg(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Ue(e,t))return;i.uniformMatrix4fv(this.addr,!1,t),Ne(e,t)}else{if(Ue(e,n))return;ju.set(n),i.uniformMatrix4fv(this.addr,!1,ju),Ne(e,n)}}function Zg(i,t){let e=this.cache;e[0]!==t&&(i.uniform1i(this.addr,t),e[0]=t)}function $g(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Ue(e,t))return;i.uniform2iv(this.addr,t),Ne(e,t)}}function Jg(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Ue(e,t))return;i.uniform3iv(this.addr,t),Ne(e,t)}}function Kg(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Ue(e,t))return;i.uniform4iv(this.addr,t),Ne(e,t)}}function jg(i,t){let e=this.cache;e[0]!==t&&(i.uniform1ui(this.addr,t),e[0]=t)}function Qg(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Ue(e,t))return;i.uniform2uiv(this.addr,t),Ne(e,t)}}function tx(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Ue(e,t))return;i.uniform3uiv(this.addr,t),Ne(e,t)}}function ex(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Ue(e,t))return;i.uniform4uiv(this.addr,t),Ne(e,t)}}function nx(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_2D_SHADOW?($u.compareFunction=wc,r=$u):r=pf,e.setTexture2D(t||r,s)}function ix(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture3D(t||gf,s)}function sx(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTextureCube(t||xf,s)}function rx(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture2DArray(t||mf,s)}function ox(i){switch(i){case 5126:return Vg;case 35664:return Hg;case 35665:return Gg;case 35666:return Wg;case 35674:return Xg;case 35675:return qg;case 35676:return Yg;case 5124:case 35670:return Zg;case 35667:case 35671:return $g;case 35668:case 35672:return Jg;case 35669:case 35673:return Kg;case 5125:return jg;case 36294:return Qg;case 36295:return tx;case 36296:return ex;case 35678:case 36198:case 36298:case 36306:case 35682:return nx;case 35679:case 36299:case 36307:return ix;case 35680:case 36300:case 36308:case 36293:return sx;case 36289:case 36303:case 36311:case 36292:return rx}}function ax(i,t){i.uniform1fv(this.addr,t)}function lx(i,t){let e=Fs(t,this.size,2);i.uniform2fv(this.addr,e)}function cx(i,t){let e=Fs(t,this.size,3);i.uniform3fv(this.addr,e)}function hx(i,t){let e=Fs(t,this.size,4);i.uniform4fv(this.addr,e)}function ux(i,t){let e=Fs(t,this.size,4);i.uniformMatrix2fv(this.addr,!1,e)}function fx(i,t){let e=Fs(t,this.size,9);i.uniformMatrix3fv(this.addr,!1,e)}function dx(i,t){let e=Fs(t,this.size,16);i.uniformMatrix4fv(this.addr,!1,e)}function px(i,t){i.uniform1iv(this.addr,t)}function mx(i,t){i.uniform2iv(this.addr,t)}function gx(i,t){i.uniform3iv(this.addr,t)}function xx(i,t){i.uniform4iv(this.addr,t)}function _x(i,t){i.uniform1uiv(this.addr,t)}function vx(i,t){i.uniform2uiv(this.addr,t)}function yx(i,t){i.uniform3uiv(this.addr,t)}function Mx(i,t){i.uniform4uiv(this.addr,t)}function bx(i,t,e){let n=this.cache,s=t.length,r=il(e,s);Ue(n,r)||(i.uniform1iv(this.addr,r),Ne(n,r));for(let o=0;o!==s;++o)e.setTexture2D(t[o]||pf,r[o])}function Sx(i,t,e){let n=this.cache,s=t.length,r=il(e,s);Ue(n,r)||(i.uniform1iv(this.addr,r),Ne(n,r));for(let o=0;o!==s;++o)e.setTexture3D(t[o]||gf,r[o])}function wx(i,t,e){let n=this.cache,s=t.length,r=il(e,s);Ue(n,r)||(i.uniform1iv(this.addr,r),Ne(n,r));for(let o=0;o!==s;++o)e.setTextureCube(t[o]||xf,r[o])}function Tx(i,t,e){let n=this.cache,s=t.length,r=il(e,s);Ue(n,r)||(i.uniform1iv(this.addr,r),Ne(n,r));for(let o=0;o!==s;++o)e.setTexture2DArray(t[o]||mf,r[o])}function Ax(i){switch(i){case 5126:return ax;case 35664:return lx;case 35665:return cx;case 35666:return hx;case 35674:return ux;case 35675:return fx;case 35676:return dx;case 5124:case 35670:return px;case 35667:case 35671:return mx;case 35668:case 35672:return gx;case 35669:case 35673:return xx;case 5125:return _x;case 36294:return vx;case 36295:return yx;case 36296:return Mx;case 35678:case 36198:case 36298:case 36306:case 35682:return bx;case 35679:case 36299:case 36307:return Sx;case 35680:case 36300:case 36308:case 36293:return wx;case 36289:case 36303:case 36311:case 36292:return Tx}}var kc=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.setValue=ox(e.type)}},Vc=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=Ax(e.type)}},Hc=class{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,n){let s=this.seq;for(let r=0,o=s.length;r!==o;++r){let a=s[r];a.setValue(t,e[a.id],n)}}},zc=/(\w+)(\])?(\[|\.)?/g;function ef(i,t){i.seq.push(t),i.map[t.id]=t}function Ex(i,t,e){let n=i.name,s=n.length;for(zc.lastIndex=0;;){let r=zc.exec(n),o=zc.lastIndex,a=r[1],l=r[2]==="]",c=r[3];if(l&&(a=a|0),c===void 0||c==="["&&o+2===s){ef(e,c===void 0?new kc(a,i,t):new Vc(a,i,t));break}else{let h=e.map[a];h===void 0&&(h=new Hc(a),ef(e,h)),e=h}}}var Ns=class{constructor(t,e){this.seq=[],this.map={};let n=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let s=0;s<n;++s){let r=t.getActiveUniform(e,s),o=t.getUniformLocation(e,r.name);Ex(r,o,this)}}setValue(t,e,n,s){let r=this.map[e];r!==void 0&&r.setValue(t,n,s)}setOptional(t,e,n){let s=e[n];s!==void 0&&this.setValue(t,n,s)}static upload(t,e,n,s){for(let r=0,o=e.length;r!==o;++r){let a=e[r],l=n[a.id];l.needsUpdate!==!1&&a.setValue(t,l.value,s)}}static seqWithValue(t,e){let n=[];for(let s=0,r=t.length;s!==r;++s){let o=t[s];o.id in e&&n.push(o)}return n}};function nf(i,t,e){let n=i.createShader(t);return i.shaderSource(n,e),i.compileShader(n),n}var Cx=37297,Rx=0;function Ix(i,t){let e=i.split(`
`),n=[],s=Math.max(t-6,0),r=Math.min(t+6,e.length);for(let o=s;o<r;o++){let a=o+1;n.push(`${a===t?">":" "} ${a}: ${e[o]}`)}return n.join(`
`)}var sf=new Gt;function Px(i){te._getMatrix(sf,te.workingColorSpace,i);let t=`mat3( ${sf.elements.map(e=>e.toFixed(4))} )`;switch(te.getTransfer(i)){case ar:return[t,"LinearTransferOETF"];case oe:return[t,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",i),[t,"LinearTransferOETF"]}}function rf(i,t,e){let n=i.getShaderParameter(t,i.COMPILE_STATUS),r=(i.getShaderInfoLog(t)||"").trim();if(n&&r==="")return"";let o=/ERROR: 0:(\d+)/.exec(r);if(o){let a=parseInt(o[1]);return e.toUpperCase()+`

`+r+`

`+Ix(i.getShaderSource(t),a)}else return r}function Lx(i,t){let e=Px(t);return[`vec4 ${i}( vec4 value ) {`,`	return ${e[1]}( vec4( value.rgb * ${e[0]}, value.a ) );`,"}"].join(`
`)}function Dx(i,t){let e;switch(t){case Mu:e="Linear";break;case bu:e="Reinhard";break;case Su:e="Cineon";break;case pa:e="ACESFilmic";break;case Tu:e="AgX";break;case Au:e="Neutral";break;case wu:e="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",t),e="Linear"}return"vec3 "+i+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}var tl=new U;function Ux(){te.getLuminanceCoefficients(tl);let i=tl.x.toFixed(4),t=tl.y.toFixed(4),e=tl.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function Nx(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Hr).join(`
`)}function Fx(i){let t=[];for(let e in i){let n=i[e];n!==!1&&t.push("#define "+e+" "+n)}return t.join(`
`)}function Ox(i,t){let e={},n=i.getProgramParameter(t,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){let r=i.getActiveAttrib(t,s),o=r.name,a=1;r.type===i.FLOAT_MAT2&&(a=2),r.type===i.FLOAT_MAT3&&(a=3),r.type===i.FLOAT_MAT4&&(a=4),e[o]={type:r.type,location:i.getAttribLocation(t,o),locationSize:a}}return e}function Hr(i){return i!==""}function of(i,t){let e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return i.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function af(i,t){return i.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var Bx=/^[ \t]*#include +<([\w\d./]+)>/gm;function Gc(i){return i.replace(Bx,kx)}var zx=new Map;function kx(i,t){let e=zt[t];if(e===void 0){let n=zx.get(t);if(n!==void 0)e=zt[n],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',t,n);else throw new Error("Can not resolve #include <"+t+">")}return Gc(e)}var Vx=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function lf(i){return i.replace(Vx,Hx)}function Hx(i,t,e,n){let s="";for(let r=parseInt(t);r<parseInt(e);r++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function cf(i){let t=`precision ${i.precision} float;
	precision ${i.precision} int;
	precision ${i.precision} sampler2D;
	precision ${i.precision} samplerCube;
	precision ${i.precision} sampler3D;
	precision ${i.precision} sampler2DArray;
	precision ${i.precision} sampler2DShadow;
	precision ${i.precision} samplerCubeShadow;
	precision ${i.precision} sampler2DArrayShadow;
	precision ${i.precision} isampler2D;
	precision ${i.precision} isampler3D;
	precision ${i.precision} isamplerCube;
	precision ${i.precision} isampler2DArray;
	precision ${i.precision} usampler2D;
	precision ${i.precision} usampler3D;
	precision ${i.precision} usamplerCube;
	precision ${i.precision} usampler2DArray;
	`;return i.precision==="highp"?t+=`
#define HIGH_PRECISION`:i.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:i.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}function Gx(i){let t="SHADOWMAP_TYPE_BASIC";return i.shadowMapType===uc?t="SHADOWMAP_TYPE_PCF":i.shadowMapType===oa?t="SHADOWMAP_TYPE_PCF_SOFT":i.shadowMapType===kn&&(t="SHADOWMAP_TYPE_VSM"),t}function Wx(i){let t="ENVMAP_TYPE_CUBE";if(i.envMap)switch(i.envMapMode){case qi:case Yi:t="ENVMAP_TYPE_CUBE";break;case Fr:t="ENVMAP_TYPE_CUBE_UV";break}return t}function Xx(i){let t="ENVMAP_MODE_REFLECTION";if(i.envMap)switch(i.envMapMode){case Yi:t="ENVMAP_MODE_REFRACTION";break}return t}function qx(i){let t="ENVMAP_BLENDING_NONE";if(i.envMap)switch(i.combine){case pc:t="ENVMAP_BLENDING_MULTIPLY";break;case vu:t="ENVMAP_BLENDING_MIX";break;case yu:t="ENVMAP_BLENDING_ADD";break}return t}function Yx(i){let t=i.envMapCubeUVHeight;if(t===null)return null;let e=Math.log2(t)-2,n=1/t;return{texelWidth:1/(3*Math.max(Math.pow(2,e),112)),texelHeight:n,maxMip:e}}function Zx(i,t,e,n){let s=i.getContext(),r=e.defines,o=e.vertexShader,a=e.fragmentShader,l=Gx(e),c=Wx(e),u=Xx(e),h=qx(e),d=Yx(e),f=Nx(e),g=Fx(r),x=s.createProgram(),m,p,y=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(m=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g].filter(Hr).join(`
`),m.length>0&&(m+=`
`),p=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g].filter(Hr).join(`
`),p.length>0&&(p+=`
`)):(m=[cf(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+u:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Hr).join(`
`),p=[cf(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+c:"",e.envMap?"#define "+u:"",e.envMap?"#define "+h:"",d?"#define CUBEUV_TEXEL_WIDTH "+d.texelWidth:"",d?"#define CUBEUV_TEXEL_HEIGHT "+d.texelHeight:"",d?"#define CUBEUV_MAX_MIP "+d.maxMip+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor||e.batchingColor?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==li?"#define TONE_MAPPING":"",e.toneMapping!==li?zt.tonemapping_pars_fragment:"",e.toneMapping!==li?Dx("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",zt.colorspace_pars_fragment,Lx("linearToOutputTexel",e.outputColorSpace),Ux(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(Hr).join(`
`)),o=Gc(o),o=of(o,e),o=af(o,e),a=Gc(a),a=of(a,e),a=af(a,e),o=lf(o),a=lf(a),e.isRawShaderMaterial!==!0&&(y=`#version 300 es
`,m=[f,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+m,p=["#define varying in",e.glslVersion===Tc?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===Tc?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+p);let M=y+m+o,_=y+p+a,S=nf(s,s.VERTEX_SHADER,M),v=nf(s,s.FRAGMENT_SHADER,_);s.attachShader(x,S),s.attachShader(x,v),e.index0AttributeName!==void 0?s.bindAttribLocation(x,0,e.index0AttributeName):e.morphTargets===!0&&s.bindAttribLocation(x,0,"position"),s.linkProgram(x);function w(C){if(i.debug.checkShaderErrors){let I=s.getProgramInfoLog(x)||"",L=s.getShaderInfoLog(S)||"",D=s.getShaderInfoLog(v)||"",O=I.trim(),N=L.trim(),G=D.trim(),V=!0,q=!0;if(s.getProgramParameter(x,s.LINK_STATUS)===!1)if(V=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,x,S,v);else{let Z=rf(s,S,"vertex"),it=rf(s,v,"fragment");console.error("THREE.WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(x,s.VALIDATE_STATUS)+`

Material Name: `+C.name+`
Material Type: `+C.type+`

Program Info Log: `+O+`
`+Z+`
`+it)}else O!==""?console.warn("THREE.WebGLProgram: Program Info Log:",O):(N===""||G==="")&&(q=!1);q&&(C.diagnostics={runnable:V,programLog:O,vertexShader:{log:N,prefix:m},fragmentShader:{log:G,prefix:p}})}s.deleteShader(S),s.deleteShader(v),A=new Ns(s,x),b=Ox(s,x)}let A;this.getUniforms=function(){return A===void 0&&w(this),A};let b;this.getAttributes=function(){return b===void 0&&w(this),b};let T=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return T===!1&&(T=s.getProgramParameter(x,Cx)),T},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(x),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=Rx++,this.cacheKey=t,this.usedTimes=1,this.program=x,this.vertexShader=S,this.fragmentShader=v,this}var $x=0,Wc=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t){let e=t.vertexShader,n=t.fragmentShader,s=this._getShaderStage(e),r=this._getShaderStage(n),o=this._getShaderCacheForMaterial(t);return o.has(s)===!1&&(o.add(s),s.usedTimes++),o.has(r)===!1&&(o.add(r),r.usedTimes++),this}remove(t){let e=this.materialCache.get(t);for(let n of e)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(t),this}getVertexShaderID(t){return this._getShaderStage(t.vertexShader).id}getFragmentShaderID(t){return this._getShaderStage(t.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){let e=this.materialCache,n=e.get(t);return n===void 0&&(n=new Set,e.set(t,n)),n}_getShaderStage(t){let e=this.shaderCache,n=e.get(t);return n===void 0&&(n=new Xc(t),e.set(t,n)),n}},Xc=class{constructor(t){this.id=$x++,this.code=t,this.usedTimes=0}};function Jx(i,t,e,n,s,r,o){let a=new ur,l=new Wc,c=new Set,u=[],h=s.logarithmicDepthBuffer,d=s.vertexTextures,f=s.precision,g={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function x(b){return c.add(b),b===0?"uv":`uv${b}`}function m(b,T,C,I,L){let D=I.fog,O=L.geometry,N=b.isMeshStandardMaterial?I.environment:null,G=(b.isMeshStandardMaterial?e:t).get(b.envMap||N),V=G&&G.mapping===Fr?G.image.height:null,q=g[b.type];b.precision!==null&&(f=s.getMaxPrecision(b.precision),f!==b.precision&&console.warn("THREE.WebGLProgram.getParameters:",b.precision,"not supported, using",f,"instead."));let Z=O.morphAttributes.position||O.morphAttributes.normal||O.morphAttributes.color,it=Z!==void 0?Z.length:0,xt=0;O.morphAttributes.position!==void 0&&(xt=1),O.morphAttributes.normal!==void 0&&(xt=2),O.morphAttributes.color!==void 0&&(xt=3);let Bt,ee,Zt,$;if(q){let re=Hn[q];Bt=re.vertexShader,ee=re.fragmentShader}else Bt=b.vertexShader,ee=b.fragmentShader,l.update(b),Zt=l.getVertexShaderID(b),$=l.getFragmentShaderID(b);let et=i.getRenderTarget(),ht=i.state.buffers.depth.getReversed(),Dt=L.isInstancedMesh===!0,St=L.isBatchedMesh===!0,Yt=!!b.map,Fe=!!b.matcap,F=!!G,pe=!!b.aoMap,kt=!!b.lightMap,Pt=!!b.bumpMap,yt=!!b.normalMap,he=!!b.displacementMap,Mt=!!b.emissiveMap,Ht=!!b.metalnessMap,Oe=!!b.roughnessMap,Ee=b.anisotropy>0,P=b.clearcoat>0,E=b.dispersion>0,H=b.iridescence>0,J=b.sheen>0,nt=b.transmission>0,Y=Ee&&!!b.anisotropyMap,Rt=P&&!!b.clearcoatMap,lt=P&&!!b.clearcoatNormalMap,At=P&&!!b.clearcoatRoughnessMap,Et=H&&!!b.iridescenceMap,ot=H&&!!b.iridescenceThicknessMap,pt=J&&!!b.sheenColorMap,Nt=J&&!!b.sheenRoughnessMap,Ct=!!b.specularMap,ft=!!b.specularColorMap,Wt=!!b.specularIntensityMap,B=nt&&!!b.transmissionMap,at=nt&&!!b.thicknessMap,ct=!!b.gradientMap,vt=!!b.alphaMap,st=b.alphaTest>0,j=!!b.alphaHash,wt=!!b.extensions,Vt=li;b.toneMapped&&(et===null||et.isXRRenderTarget===!0)&&(Vt=i.toneMapping);let me={shaderID:q,shaderType:b.type,shaderName:b.name,vertexShader:Bt,fragmentShader:ee,defines:b.defines,customVertexShaderID:Zt,customFragmentShaderID:$,isRawShaderMaterial:b.isRawShaderMaterial===!0,glslVersion:b.glslVersion,precision:f,batching:St,batchingColor:St&&L._colorsTexture!==null,instancing:Dt,instancingColor:Dt&&L.instanceColor!==null,instancingMorph:Dt&&L.morphTexture!==null,supportsVertexTextures:d,outputColorSpace:et===null?i.outputColorSpace:et.isXRRenderTarget===!0?et.texture.colorSpace:si,alphaToCoverage:!!b.alphaToCoverage,map:Yt,matcap:Fe,envMap:F,envMapMode:F&&G.mapping,envMapCubeUVHeight:V,aoMap:pe,lightMap:kt,bumpMap:Pt,normalMap:yt,displacementMap:d&&he,emissiveMap:Mt,normalMapObjectSpace:yt&&b.normalMapType===Iu,normalMapTangentSpace:yt&&b.normalMapType===Sc,metalnessMap:Ht,roughnessMap:Oe,anisotropy:Ee,anisotropyMap:Y,clearcoat:P,clearcoatMap:Rt,clearcoatNormalMap:lt,clearcoatRoughnessMap:At,dispersion:E,iridescence:H,iridescenceMap:Et,iridescenceThicknessMap:ot,sheen:J,sheenColorMap:pt,sheenRoughnessMap:Nt,specularMap:Ct,specularColorMap:ft,specularIntensityMap:Wt,transmission:nt,transmissionMap:B,thicknessMap:at,gradientMap:ct,opaque:b.transparent===!1&&b.blending===Fi&&b.alphaToCoverage===!1,alphaMap:vt,alphaTest:st,alphaHash:j,combine:b.combine,mapUv:Yt&&x(b.map.channel),aoMapUv:pe&&x(b.aoMap.channel),lightMapUv:kt&&x(b.lightMap.channel),bumpMapUv:Pt&&x(b.bumpMap.channel),normalMapUv:yt&&x(b.normalMap.channel),displacementMapUv:he&&x(b.displacementMap.channel),emissiveMapUv:Mt&&x(b.emissiveMap.channel),metalnessMapUv:Ht&&x(b.metalnessMap.channel),roughnessMapUv:Oe&&x(b.roughnessMap.channel),anisotropyMapUv:Y&&x(b.anisotropyMap.channel),clearcoatMapUv:Rt&&x(b.clearcoatMap.channel),clearcoatNormalMapUv:lt&&x(b.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:At&&x(b.clearcoatRoughnessMap.channel),iridescenceMapUv:Et&&x(b.iridescenceMap.channel),iridescenceThicknessMapUv:ot&&x(b.iridescenceThicknessMap.channel),sheenColorMapUv:pt&&x(b.sheenColorMap.channel),sheenRoughnessMapUv:Nt&&x(b.sheenRoughnessMap.channel),specularMapUv:Ct&&x(b.specularMap.channel),specularColorMapUv:ft&&x(b.specularColorMap.channel),specularIntensityMapUv:Wt&&x(b.specularIntensityMap.channel),transmissionMapUv:B&&x(b.transmissionMap.channel),thicknessMapUv:at&&x(b.thicknessMap.channel),alphaMapUv:vt&&x(b.alphaMap.channel),vertexTangents:!!O.attributes.tangent&&(yt||Ee),vertexColors:b.vertexColors,vertexAlphas:b.vertexColors===!0&&!!O.attributes.color&&O.attributes.color.itemSize===4,pointsUvs:L.isPoints===!0&&!!O.attributes.uv&&(Yt||vt),fog:!!D,useFog:b.fog===!0,fogExp2:!!D&&D.isFogExp2,flatShading:b.flatShading===!0&&b.wireframe===!1,sizeAttenuation:b.sizeAttenuation===!0,logarithmicDepthBuffer:h,reversedDepthBuffer:ht,skinning:L.isSkinnedMesh===!0,morphTargets:O.morphAttributes.position!==void 0,morphNormals:O.morphAttributes.normal!==void 0,morphColors:O.morphAttributes.color!==void 0,morphTargetsCount:it,morphTextureStride:xt,numDirLights:T.directional.length,numPointLights:T.point.length,numSpotLights:T.spot.length,numSpotLightMaps:T.spotLightMap.length,numRectAreaLights:T.rectArea.length,numHemiLights:T.hemi.length,numDirLightShadows:T.directionalShadowMap.length,numPointLightShadows:T.pointShadowMap.length,numSpotLightShadows:T.spotShadowMap.length,numSpotLightShadowsWithMaps:T.numSpotLightShadowsWithMaps,numLightProbes:T.numLightProbes,numClippingPlanes:o.numPlanes,numClipIntersection:o.numIntersection,dithering:b.dithering,shadowMapEnabled:i.shadowMap.enabled&&C.length>0,shadowMapType:i.shadowMap.type,toneMapping:Vt,decodeVideoTexture:Yt&&b.map.isVideoTexture===!0&&te.getTransfer(b.map.colorSpace)===oe,decodeVideoTextureEmissive:Mt&&b.emissiveMap.isVideoTexture===!0&&te.getTransfer(b.emissiveMap.colorSpace)===oe,premultipliedAlpha:b.premultipliedAlpha,doubleSided:b.side===ce,flipSided:b.side===De,useDepthPacking:b.depthPacking>=0,depthPacking:b.depthPacking||0,index0AttributeName:b.index0AttributeName,extensionClipCullDistance:wt&&b.extensions.clipCullDistance===!0&&n.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(wt&&b.extensions.multiDraw===!0||St)&&n.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:n.has("KHR_parallel_shader_compile"),customProgramCacheKey:b.customProgramCacheKey()};return me.vertexUv1s=c.has(1),me.vertexUv2s=c.has(2),me.vertexUv3s=c.has(3),c.clear(),me}function p(b){let T=[];if(b.shaderID?T.push(b.shaderID):(T.push(b.customVertexShaderID),T.push(b.customFragmentShaderID)),b.defines!==void 0)for(let C in b.defines)T.push(C),T.push(b.defines[C]);return b.isRawShaderMaterial===!1&&(y(T,b),M(T,b),T.push(i.outputColorSpace)),T.push(b.customProgramCacheKey),T.join()}function y(b,T){b.push(T.precision),b.push(T.outputColorSpace),b.push(T.envMapMode),b.push(T.envMapCubeUVHeight),b.push(T.mapUv),b.push(T.alphaMapUv),b.push(T.lightMapUv),b.push(T.aoMapUv),b.push(T.bumpMapUv),b.push(T.normalMapUv),b.push(T.displacementMapUv),b.push(T.emissiveMapUv),b.push(T.metalnessMapUv),b.push(T.roughnessMapUv),b.push(T.anisotropyMapUv),b.push(T.clearcoatMapUv),b.push(T.clearcoatNormalMapUv),b.push(T.clearcoatRoughnessMapUv),b.push(T.iridescenceMapUv),b.push(T.iridescenceThicknessMapUv),b.push(T.sheenColorMapUv),b.push(T.sheenRoughnessMapUv),b.push(T.specularMapUv),b.push(T.specularColorMapUv),b.push(T.specularIntensityMapUv),b.push(T.transmissionMapUv),b.push(T.thicknessMapUv),b.push(T.combine),b.push(T.fogExp2),b.push(T.sizeAttenuation),b.push(T.morphTargetsCount),b.push(T.morphAttributeCount),b.push(T.numDirLights),b.push(T.numPointLights),b.push(T.numSpotLights),b.push(T.numSpotLightMaps),b.push(T.numHemiLights),b.push(T.numRectAreaLights),b.push(T.numDirLightShadows),b.push(T.numPointLightShadows),b.push(T.numSpotLightShadows),b.push(T.numSpotLightShadowsWithMaps),b.push(T.numLightProbes),b.push(T.shadowMapType),b.push(T.toneMapping),b.push(T.numClippingPlanes),b.push(T.numClipIntersection),b.push(T.depthPacking)}function M(b,T){a.disableAll(),T.supportsVertexTextures&&a.enable(0),T.instancing&&a.enable(1),T.instancingColor&&a.enable(2),T.instancingMorph&&a.enable(3),T.matcap&&a.enable(4),T.envMap&&a.enable(5),T.normalMapObjectSpace&&a.enable(6),T.normalMapTangentSpace&&a.enable(7),T.clearcoat&&a.enable(8),T.iridescence&&a.enable(9),T.alphaTest&&a.enable(10),T.vertexColors&&a.enable(11),T.vertexAlphas&&a.enable(12),T.vertexUv1s&&a.enable(13),T.vertexUv2s&&a.enable(14),T.vertexUv3s&&a.enable(15),T.vertexTangents&&a.enable(16),T.anisotropy&&a.enable(17),T.alphaHash&&a.enable(18),T.batching&&a.enable(19),T.dispersion&&a.enable(20),T.batchingColor&&a.enable(21),T.gradientMap&&a.enable(22),b.push(a.mask),a.disableAll(),T.fog&&a.enable(0),T.useFog&&a.enable(1),T.flatShading&&a.enable(2),T.logarithmicDepthBuffer&&a.enable(3),T.reversedDepthBuffer&&a.enable(4),T.skinning&&a.enable(5),T.morphTargets&&a.enable(6),T.morphNormals&&a.enable(7),T.morphColors&&a.enable(8),T.premultipliedAlpha&&a.enable(9),T.shadowMapEnabled&&a.enable(10),T.doubleSided&&a.enable(11),T.flipSided&&a.enable(12),T.useDepthPacking&&a.enable(13),T.dithering&&a.enable(14),T.transmission&&a.enable(15),T.sheen&&a.enable(16),T.opaque&&a.enable(17),T.pointsUvs&&a.enable(18),T.decodeVideoTexture&&a.enable(19),T.decodeVideoTextureEmissive&&a.enable(20),T.alphaToCoverage&&a.enable(21),b.push(a.mask)}function _(b){let T=g[b.type],C;if(T){let I=Hn[T];C=Vu.clone(I.uniforms)}else C=b.uniforms;return C}function S(b,T){let C;for(let I=0,L=u.length;I<L;I++){let D=u[I];if(D.cacheKey===T){C=D,++C.usedTimes;break}}return C===void 0&&(C=new Zx(i,T,b,r),u.push(C)),C}function v(b){if(--b.usedTimes===0){let T=u.indexOf(b);u[T]=u[u.length-1],u.pop(),b.destroy()}}function w(b){l.remove(b)}function A(){l.dispose()}return{getParameters:m,getProgramCacheKey:p,getUniforms:_,acquireProgram:S,releaseProgram:v,releaseShaderCache:w,programs:u,dispose:A}}function Kx(){let i=new WeakMap;function t(o){return i.has(o)}function e(o){let a=i.get(o);return a===void 0&&(a={},i.set(o,a)),a}function n(o){i.delete(o)}function s(o,a,l){i.get(o)[a]=l}function r(){i=new WeakMap}return{has:t,get:e,remove:n,update:s,dispose:r}}function jx(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.material.id!==t.material.id?i.material.id-t.material.id:i.z!==t.z?i.z-t.z:i.id-t.id}function hf(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.z!==t.z?t.z-i.z:i.id-t.id}function uf(){let i=[],t=0,e=[],n=[],s=[];function r(){t=0,e.length=0,n.length=0,s.length=0}function o(h,d,f,g,x,m){let p=i[t];return p===void 0?(p={id:h.id,object:h,geometry:d,material:f,groupOrder:g,renderOrder:h.renderOrder,z:x,group:m},i[t]=p):(p.id=h.id,p.object=h,p.geometry=d,p.material=f,p.groupOrder=g,p.renderOrder=h.renderOrder,p.z=x,p.group=m),t++,p}function a(h,d,f,g,x,m){let p=o(h,d,f,g,x,m);f.transmission>0?n.push(p):f.transparent===!0?s.push(p):e.push(p)}function l(h,d,f,g,x,m){let p=o(h,d,f,g,x,m);f.transmission>0?n.unshift(p):f.transparent===!0?s.unshift(p):e.unshift(p)}function c(h,d){e.length>1&&e.sort(h||jx),n.length>1&&n.sort(d||hf),s.length>1&&s.sort(d||hf)}function u(){for(let h=t,d=i.length;h<d;h++){let f=i[h];if(f.id===null)break;f.id=null,f.object=null,f.geometry=null,f.material=null,f.group=null}}return{opaque:e,transmissive:n,transparent:s,init:r,push:a,unshift:l,finish:u,sort:c}}function Qx(){let i=new WeakMap;function t(n,s){let r=i.get(n),o;return r===void 0?(o=new uf,i.set(n,[o])):s>=r.length?(o=new uf,r.push(o)):o=r[s],o}function e(){i=new WeakMap}return{get:t,dispose:e}}function t_(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"DirectionalLight":e={direction:new U,color:new Ft};break;case"SpotLight":e={position:new U,direction:new U,color:new Ft,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new U,color:new Ft,distance:0,decay:0};break;case"HemisphereLight":e={direction:new U,skyColor:new Ft,groundColor:new Ft};break;case"RectAreaLight":e={color:new Ft,position:new U,halfWidth:new U,halfHeight:new U};break}return i[t.id]=e,e}}}function e_(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new mt};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new mt};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new mt,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[t.id]=e,e}}}var n_=0;function i_(i,t){return(t.castShadow?2:0)-(i.castShadow?2:0)+(t.map?1:0)-(i.map?1:0)}function s_(i){let t=new t_,e=e_(),n={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new U);let s=new U,r=new jt,o=new jt;function a(c){let u=0,h=0,d=0;for(let b=0;b<9;b++)n.probe[b].set(0,0,0);let f=0,g=0,x=0,m=0,p=0,y=0,M=0,_=0,S=0,v=0,w=0;c.sort(i_);for(let b=0,T=c.length;b<T;b++){let C=c[b],I=C.color,L=C.intensity,D=C.distance,O=C.shadow&&C.shadow.map?C.shadow.map.texture:null;if(C.isAmbientLight)u+=I.r*L,h+=I.g*L,d+=I.b*L;else if(C.isLightProbe){for(let N=0;N<9;N++)n.probe[N].addScaledVector(C.sh.coefficients[N],L);w++}else if(C.isDirectionalLight){let N=t.get(C);if(N.color.copy(C.color).multiplyScalar(C.intensity),C.castShadow){let G=C.shadow,V=e.get(C);V.shadowIntensity=G.intensity,V.shadowBias=G.bias,V.shadowNormalBias=G.normalBias,V.shadowRadius=G.radius,V.shadowMapSize=G.mapSize,n.directionalShadow[f]=V,n.directionalShadowMap[f]=O,n.directionalShadowMatrix[f]=C.shadow.matrix,y++}n.directional[f]=N,f++}else if(C.isSpotLight){let N=t.get(C);N.position.setFromMatrixPosition(C.matrixWorld),N.color.copy(I).multiplyScalar(L),N.distance=D,N.coneCos=Math.cos(C.angle),N.penumbraCos=Math.cos(C.angle*(1-C.penumbra)),N.decay=C.decay,n.spot[x]=N;let G=C.shadow;if(C.map&&(n.spotLightMap[S]=C.map,S++,G.updateMatrices(C),C.castShadow&&v++),n.spotLightMatrix[x]=G.matrix,C.castShadow){let V=e.get(C);V.shadowIntensity=G.intensity,V.shadowBias=G.bias,V.shadowNormalBias=G.normalBias,V.shadowRadius=G.radius,V.shadowMapSize=G.mapSize,n.spotShadow[x]=V,n.spotShadowMap[x]=O,_++}x++}else if(C.isRectAreaLight){let N=t.get(C);N.color.copy(I).multiplyScalar(L),N.halfWidth.set(C.width*.5,0,0),N.halfHeight.set(0,C.height*.5,0),n.rectArea[m]=N,m++}else if(C.isPointLight){let N=t.get(C);if(N.color.copy(C.color).multiplyScalar(C.intensity),N.distance=C.distance,N.decay=C.decay,C.castShadow){let G=C.shadow,V=e.get(C);V.shadowIntensity=G.intensity,V.shadowBias=G.bias,V.shadowNormalBias=G.normalBias,V.shadowRadius=G.radius,V.shadowMapSize=G.mapSize,V.shadowCameraNear=G.camera.near,V.shadowCameraFar=G.camera.far,n.pointShadow[g]=V,n.pointShadowMap[g]=O,n.pointShadowMatrix[g]=C.shadow.matrix,M++}n.point[g]=N,g++}else if(C.isHemisphereLight){let N=t.get(C);N.skyColor.copy(C.color).multiplyScalar(L),N.groundColor.copy(C.groundColor).multiplyScalar(L),n.hemi[p]=N,p++}}m>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=ut.LTC_FLOAT_1,n.rectAreaLTC2=ut.LTC_FLOAT_2):(n.rectAreaLTC1=ut.LTC_HALF_1,n.rectAreaLTC2=ut.LTC_HALF_2)),n.ambient[0]=u,n.ambient[1]=h,n.ambient[2]=d;let A=n.hash;(A.directionalLength!==f||A.pointLength!==g||A.spotLength!==x||A.rectAreaLength!==m||A.hemiLength!==p||A.numDirectionalShadows!==y||A.numPointShadows!==M||A.numSpotShadows!==_||A.numSpotMaps!==S||A.numLightProbes!==w)&&(n.directional.length=f,n.spot.length=x,n.rectArea.length=m,n.point.length=g,n.hemi.length=p,n.directionalShadow.length=y,n.directionalShadowMap.length=y,n.pointShadow.length=M,n.pointShadowMap.length=M,n.spotShadow.length=_,n.spotShadowMap.length=_,n.directionalShadowMatrix.length=y,n.pointShadowMatrix.length=M,n.spotLightMatrix.length=_+S-v,n.spotLightMap.length=S,n.numSpotLightShadowsWithMaps=v,n.numLightProbes=w,A.directionalLength=f,A.pointLength=g,A.spotLength=x,A.rectAreaLength=m,A.hemiLength=p,A.numDirectionalShadows=y,A.numPointShadows=M,A.numSpotShadows=_,A.numSpotMaps=S,A.numLightProbes=w,n.version=n_++)}function l(c,u){let h=0,d=0,f=0,g=0,x=0,m=u.matrixWorldInverse;for(let p=0,y=c.length;p<y;p++){let M=c[p];if(M.isDirectionalLight){let _=n.directional[h];_.direction.setFromMatrixPosition(M.matrixWorld),s.setFromMatrixPosition(M.target.matrixWorld),_.direction.sub(s),_.direction.transformDirection(m),h++}else if(M.isSpotLight){let _=n.spot[f];_.position.setFromMatrixPosition(M.matrixWorld),_.position.applyMatrix4(m),_.direction.setFromMatrixPosition(M.matrixWorld),s.setFromMatrixPosition(M.target.matrixWorld),_.direction.sub(s),_.direction.transformDirection(m),f++}else if(M.isRectAreaLight){let _=n.rectArea[g];_.position.setFromMatrixPosition(M.matrixWorld),_.position.applyMatrix4(m),o.identity(),r.copy(M.matrixWorld),r.premultiply(m),o.extractRotation(r),_.halfWidth.set(M.width*.5,0,0),_.halfHeight.set(0,M.height*.5,0),_.halfWidth.applyMatrix4(o),_.halfHeight.applyMatrix4(o),g++}else if(M.isPointLight){let _=n.point[d];_.position.setFromMatrixPosition(M.matrixWorld),_.position.applyMatrix4(m),d++}else if(M.isHemisphereLight){let _=n.hemi[x];_.direction.setFromMatrixPosition(M.matrixWorld),_.direction.transformDirection(m),x++}}}return{setup:a,setupView:l,state:n}}function ff(i){let t=new s_(i),e=[],n=[];function s(u){c.camera=u,e.length=0,n.length=0}function r(u){e.push(u)}function o(u){n.push(u)}function a(){t.setup(e)}function l(u){t.setupView(e,u)}let c={lightsArray:e,shadowsArray:n,camera:null,lights:t,transmissionRenderTarget:{}};return{init:s,state:c,setupLights:a,setupLightsView:l,pushLight:r,pushShadow:o}}function r_(i){let t=new WeakMap;function e(s,r=0){let o=t.get(s),a;return o===void 0?(a=new ff(i),t.set(s,[a])):r>=o.length?(a=new ff(i),o.push(a)):a=o[r],a}function n(){t=new WeakMap}return{get:e,dispose:n}}var o_=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,a_=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
#include <packing>
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = unpackRGBATo2Half( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ) );
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = unpackRGBAToDepth( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ) );
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( squared_mean - mean * mean );
	gl_FragColor = pack2HalfToRGBA( vec2( mean, std_dev ) );
}`;function l_(i,t,e){let n=new Ts,s=new mt,r=new mt,o=new Kt,a=new Yo({depthPacking:Ru}),l=new Zo,c={},u=e.maxTextureSize,h={[ii]:De,[De]:ii,[ce]:ce},d=new ge({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new mt},radius:{value:4}},vertexShader:o_,fragmentShader:a_}),f=d.clone();f.defines.HORIZONTAL_PASS=1;let g=new de;g.setAttribute("position",new fe(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let x=new Te(g,d),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=uc;let p=this.type;this.render=function(v,w,A){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||v.length===0)return;let b=i.getRenderTarget(),T=i.getActiveCubeFace(),C=i.getActiveMipmapLevel(),I=i.state;I.setBlending(ai),I.buffers.depth.getReversed()===!0?I.buffers.color.setClear(0,0,0,0):I.buffers.color.setClear(1,1,1,1),I.buffers.depth.setTest(!0),I.setScissorTest(!1);let L=p!==kn&&this.type===kn,D=p===kn&&this.type!==kn;for(let O=0,N=v.length;O<N;O++){let G=v[O],V=G.shadow;if(V===void 0){console.warn("THREE.WebGLShadowMap:",G,"has no shadow.");continue}if(V.autoUpdate===!1&&V.needsUpdate===!1)continue;s.copy(V.mapSize);let q=V.getFrameExtents();if(s.multiply(q),r.copy(V.mapSize),(s.x>u||s.y>u)&&(s.x>u&&(r.x=Math.floor(u/q.x),s.x=r.x*q.x,V.mapSize.x=r.x),s.y>u&&(r.y=Math.floor(u/q.y),s.y=r.y*q.y,V.mapSize.y=r.y)),V.map===null||L===!0||D===!0){let it=this.type!==kn?{minFilter:sn,magFilter:sn}:{};V.map!==null&&V.map.dispose(),V.map=new Ke(s.x,s.y,it),V.map.texture.name=G.name+".shadowMap",V.camera.updateProjectionMatrix()}i.setRenderTarget(V.map),i.clear();let Z=V.getViewportCount();for(let it=0;it<Z;it++){let xt=V.getViewport(it);o.set(r.x*xt.x,r.y*xt.y,r.x*xt.z,r.y*xt.w),I.viewport(o),V.updateMatrices(G,it),n=V.getFrustum(),_(w,A,V.camera,G,this.type)}V.isPointLightShadow!==!0&&this.type===kn&&y(V,A),V.needsUpdate=!1}p=this.type,m.needsUpdate=!1,i.setRenderTarget(b,T,C)};function y(v,w){let A=t.update(x);d.defines.VSM_SAMPLES!==v.blurSamples&&(d.defines.VSM_SAMPLES=v.blurSamples,f.defines.VSM_SAMPLES=v.blurSamples,d.needsUpdate=!0,f.needsUpdate=!0),v.mapPass===null&&(v.mapPass=new Ke(s.x,s.y)),d.uniforms.shadow_pass.value=v.map.texture,d.uniforms.resolution.value=v.mapSize,d.uniforms.radius.value=v.radius,i.setRenderTarget(v.mapPass),i.clear(),i.renderBufferDirect(w,null,A,d,x,null),f.uniforms.shadow_pass.value=v.mapPass.texture,f.uniforms.resolution.value=v.mapSize,f.uniforms.radius.value=v.radius,i.setRenderTarget(v.map),i.clear(),i.renderBufferDirect(w,null,A,f,x,null)}function M(v,w,A,b){let T=null,C=A.isPointLight===!0?v.customDistanceMaterial:v.customDepthMaterial;if(C!==void 0)T=C;else if(T=A.isPointLight===!0?l:a,i.localClippingEnabled&&w.clipShadows===!0&&Array.isArray(w.clippingPlanes)&&w.clippingPlanes.length!==0||w.displacementMap&&w.displacementScale!==0||w.alphaMap&&w.alphaTest>0||w.map&&w.alphaTest>0||w.alphaToCoverage===!0){let I=T.uuid,L=w.uuid,D=c[I];D===void 0&&(D={},c[I]=D);let O=D[L];O===void 0&&(O=T.clone(),D[L]=O,w.addEventListener("dispose",S)),T=O}if(T.visible=w.visible,T.wireframe=w.wireframe,b===kn?T.side=w.shadowSide!==null?w.shadowSide:w.side:T.side=w.shadowSide!==null?w.shadowSide:h[w.side],T.alphaMap=w.alphaMap,T.alphaTest=w.alphaToCoverage===!0?.5:w.alphaTest,T.map=w.map,T.clipShadows=w.clipShadows,T.clippingPlanes=w.clippingPlanes,T.clipIntersection=w.clipIntersection,T.displacementMap=w.displacementMap,T.displacementScale=w.displacementScale,T.displacementBias=w.displacementBias,T.wireframeLinewidth=w.wireframeLinewidth,T.linewidth=w.linewidth,A.isPointLight===!0&&T.isMeshDistanceMaterial===!0){let I=i.properties.get(T);I.light=A}return T}function _(v,w,A,b,T){if(v.visible===!1)return;if(v.layers.test(w.layers)&&(v.isMesh||v.isLine||v.isPoints)&&(v.castShadow||v.receiveShadow&&T===kn)&&(!v.frustumCulled||n.intersectsObject(v))){v.modelViewMatrix.multiplyMatrices(A.matrixWorldInverse,v.matrixWorld);let L=t.update(v),D=v.material;if(Array.isArray(D)){let O=L.groups;for(let N=0,G=O.length;N<G;N++){let V=O[N],q=D[V.materialIndex];if(q&&q.visible){let Z=M(v,q,b,T);v.onBeforeShadow(i,v,w,A,L,Z,V),i.renderBufferDirect(A,null,L,Z,v,V),v.onAfterShadow(i,v,w,A,L,Z,V)}}}else if(D.visible){let O=M(v,D,b,T);v.onBeforeShadow(i,v,w,A,L,O,null),i.renderBufferDirect(A,null,L,O,v,null),v.onAfterShadow(i,v,w,A,L,O,null)}}let I=v.children;for(let L=0,D=I.length;L<D;L++)_(I[L],w,A,b,T)}function S(v){v.target.removeEventListener("dispose",S);for(let A in c){let b=c[A],T=v.target.uuid;T in b&&(b[T].dispose(),delete b[T])}}}var c_={[aa]:la,[ca]:fa,[ha]:da,[Oi]:ua,[la]:aa,[fa]:ca,[da]:ha,[ua]:Oi};function h_(i,t){function e(){let B=!1,at=new Kt,ct=null,vt=new Kt(0,0,0,0);return{setMask:function(st){ct!==st&&!B&&(i.colorMask(st,st,st,st),ct=st)},setLocked:function(st){B=st},setClear:function(st,j,wt,Vt,me){me===!0&&(st*=Vt,j*=Vt,wt*=Vt),at.set(st,j,wt,Vt),vt.equals(at)===!1&&(i.clearColor(st,j,wt,Vt),vt.copy(at))},reset:function(){B=!1,ct=null,vt.set(-1,0,0,0)}}}function n(){let B=!1,at=!1,ct=null,vt=null,st=null;return{setReversed:function(j){if(at!==j){let wt=t.get("EXT_clip_control");j?wt.clipControlEXT(wt.LOWER_LEFT_EXT,wt.ZERO_TO_ONE_EXT):wt.clipControlEXT(wt.LOWER_LEFT_EXT,wt.NEGATIVE_ONE_TO_ONE_EXT),at=j;let Vt=st;st=null,this.setClear(Vt)}},getReversed:function(){return at},setTest:function(j){j?et(i.DEPTH_TEST):ht(i.DEPTH_TEST)},setMask:function(j){ct!==j&&!B&&(i.depthMask(j),ct=j)},setFunc:function(j){if(at&&(j=c_[j]),vt!==j){switch(j){case aa:i.depthFunc(i.NEVER);break;case la:i.depthFunc(i.ALWAYS);break;case ca:i.depthFunc(i.LESS);break;case Oi:i.depthFunc(i.LEQUAL);break;case ha:i.depthFunc(i.EQUAL);break;case ua:i.depthFunc(i.GEQUAL);break;case fa:i.depthFunc(i.GREATER);break;case da:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}vt=j}},setLocked:function(j){B=j},setClear:function(j){st!==j&&(at&&(j=1-j),i.clearDepth(j),st=j)},reset:function(){B=!1,ct=null,vt=null,st=null,at=!1}}}function s(){let B=!1,at=null,ct=null,vt=null,st=null,j=null,wt=null,Vt=null,me=null;return{setTest:function(re){B||(re?et(i.STENCIL_TEST):ht(i.STENCIL_TEST))},setMask:function(re){at!==re&&!B&&(i.stencilMask(re),at=re)},setFunc:function(re,Zn,Nn){(ct!==re||vt!==Zn||st!==Nn)&&(i.stencilFunc(re,Zn,Nn),ct=re,vt=Zn,st=Nn)},setOp:function(re,Zn,Nn){(j!==re||wt!==Zn||Vt!==Nn)&&(i.stencilOp(re,Zn,Nn),j=re,wt=Zn,Vt=Nn)},setLocked:function(re){B=re},setClear:function(re){me!==re&&(i.clearStencil(re),me=re)},reset:function(){B=!1,at=null,ct=null,vt=null,st=null,j=null,wt=null,Vt=null,me=null}}}let r=new e,o=new n,a=new s,l=new WeakMap,c=new WeakMap,u={},h={},d=new WeakMap,f=[],g=null,x=!1,m=null,p=null,y=null,M=null,_=null,S=null,v=null,w=new Ft(0,0,0),A=0,b=!1,T=null,C=null,I=null,L=null,D=null,O=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS),N=!1,G=0,V=i.getParameter(i.VERSION);V.indexOf("WebGL")!==-1?(G=parseFloat(/^WebGL (\d)/.exec(V)[1]),N=G>=1):V.indexOf("OpenGL ES")!==-1&&(G=parseFloat(/^OpenGL ES (\d)/.exec(V)[1]),N=G>=2);let q=null,Z={},it=i.getParameter(i.SCISSOR_BOX),xt=i.getParameter(i.VIEWPORT),Bt=new Kt().fromArray(it),ee=new Kt().fromArray(xt);function Zt(B,at,ct,vt){let st=new Uint8Array(4),j=i.createTexture();i.bindTexture(B,j),i.texParameteri(B,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(B,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let wt=0;wt<ct;wt++)B===i.TEXTURE_3D||B===i.TEXTURE_2D_ARRAY?i.texImage3D(at,0,i.RGBA,1,1,vt,0,i.RGBA,i.UNSIGNED_BYTE,st):i.texImage2D(at+wt,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,st);return j}let $={};$[i.TEXTURE_2D]=Zt(i.TEXTURE_2D,i.TEXTURE_2D,1),$[i.TEXTURE_CUBE_MAP]=Zt(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),$[i.TEXTURE_2D_ARRAY]=Zt(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),$[i.TEXTURE_3D]=Zt(i.TEXTURE_3D,i.TEXTURE_3D,1,1),r.setClear(0,0,0,1),o.setClear(1),a.setClear(0),et(i.DEPTH_TEST),o.setFunc(Oi),Pt(!1),yt(hc),et(i.CULL_FACE),pe(ai);function et(B){u[B]!==!0&&(i.enable(B),u[B]=!0)}function ht(B){u[B]!==!1&&(i.disable(B),u[B]=!1)}function Dt(B,at){return h[B]!==at?(i.bindFramebuffer(B,at),h[B]=at,B===i.DRAW_FRAMEBUFFER&&(h[i.FRAMEBUFFER]=at),B===i.FRAMEBUFFER&&(h[i.DRAW_FRAMEBUFFER]=at),!0):!1}function St(B,at){let ct=f,vt=!1;if(B){ct=d.get(at),ct===void 0&&(ct=[],d.set(at,ct));let st=B.textures;if(ct.length!==st.length||ct[0]!==i.COLOR_ATTACHMENT0){for(let j=0,wt=st.length;j<wt;j++)ct[j]=i.COLOR_ATTACHMENT0+j;ct.length=st.length,vt=!0}}else ct[0]!==i.BACK&&(ct[0]=i.BACK,vt=!0);vt&&i.drawBuffers(ct)}function Yt(B){return g!==B?(i.useProgram(B),g=B,!0):!1}let Fe={[yi]:i.FUNC_ADD,[nu]:i.FUNC_SUBTRACT,[iu]:i.FUNC_REVERSE_SUBTRACT};Fe[su]=i.MIN,Fe[ru]=i.MAX;let F={[ou]:i.ZERO,[au]:i.ONE,[lu]:i.SRC_COLOR,[Ro]:i.SRC_ALPHA,[pu]:i.SRC_ALPHA_SATURATE,[fu]:i.DST_COLOR,[hu]:i.DST_ALPHA,[cu]:i.ONE_MINUS_SRC_COLOR,[Io]:i.ONE_MINUS_SRC_ALPHA,[du]:i.ONE_MINUS_DST_COLOR,[uu]:i.ONE_MINUS_DST_ALPHA,[mu]:i.CONSTANT_COLOR,[gu]:i.ONE_MINUS_CONSTANT_COLOR,[xu]:i.CONSTANT_ALPHA,[_u]:i.ONE_MINUS_CONSTANT_ALPHA};function pe(B,at,ct,vt,st,j,wt,Vt,me,re){if(B===ai){x===!0&&(ht(i.BLEND),x=!1);return}if(x===!1&&(et(i.BLEND),x=!0),B!==eu){if(B!==m||re!==b){if((p!==yi||_!==yi)&&(i.blendEquation(i.FUNC_ADD),p=yi,_=yi),re)switch(B){case Fi:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Ti:i.blendFunc(i.ONE,i.ONE);break;case fc:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case dc:i.blendFuncSeparate(i.DST_COLOR,i.ONE_MINUS_SRC_ALPHA,i.ZERO,i.ONE);break;default:console.error("THREE.WebGLState: Invalid blending: ",B);break}else switch(B){case Fi:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Ti:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE,i.ONE,i.ONE);break;case fc:console.error("THREE.WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case dc:console.error("THREE.WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:console.error("THREE.WebGLState: Invalid blending: ",B);break}y=null,M=null,S=null,v=null,w.set(0,0,0),A=0,m=B,b=re}return}st=st||at,j=j||ct,wt=wt||vt,(at!==p||st!==_)&&(i.blendEquationSeparate(Fe[at],Fe[st]),p=at,_=st),(ct!==y||vt!==M||j!==S||wt!==v)&&(i.blendFuncSeparate(F[ct],F[vt],F[j],F[wt]),y=ct,M=vt,S=j,v=wt),(Vt.equals(w)===!1||me!==A)&&(i.blendColor(Vt.r,Vt.g,Vt.b,me),w.copy(Vt),A=me),m=B,b=!1}function kt(B,at){B.side===ce?ht(i.CULL_FACE):et(i.CULL_FACE);let ct=B.side===De;at&&(ct=!ct),Pt(ct),B.blending===Fi&&B.transparent===!1?pe(ai):pe(B.blending,B.blendEquation,B.blendSrc,B.blendDst,B.blendEquationAlpha,B.blendSrcAlpha,B.blendDstAlpha,B.blendColor,B.blendAlpha,B.premultipliedAlpha),o.setFunc(B.depthFunc),o.setTest(B.depthTest),o.setMask(B.depthWrite),r.setMask(B.colorWrite);let vt=B.stencilWrite;a.setTest(vt),vt&&(a.setMask(B.stencilWriteMask),a.setFunc(B.stencilFunc,B.stencilRef,B.stencilFuncMask),a.setOp(B.stencilFail,B.stencilZFail,B.stencilZPass)),Mt(B.polygonOffset,B.polygonOffsetFactor,B.polygonOffsetUnits),B.alphaToCoverage===!0?et(i.SAMPLE_ALPHA_TO_COVERAGE):ht(i.SAMPLE_ALPHA_TO_COVERAGE)}function Pt(B){T!==B&&(B?i.frontFace(i.CW):i.frontFace(i.CCW),T=B)}function yt(B){B!==Qh?(et(i.CULL_FACE),B!==C&&(B===hc?i.cullFace(i.BACK):B===tu?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):ht(i.CULL_FACE),C=B}function he(B){B!==I&&(N&&i.lineWidth(B),I=B)}function Mt(B,at,ct){B?(et(i.POLYGON_OFFSET_FILL),(L!==at||D!==ct)&&(i.polygonOffset(at,ct),L=at,D=ct)):ht(i.POLYGON_OFFSET_FILL)}function Ht(B){B?et(i.SCISSOR_TEST):ht(i.SCISSOR_TEST)}function Oe(B){B===void 0&&(B=i.TEXTURE0+O-1),q!==B&&(i.activeTexture(B),q=B)}function Ee(B,at,ct){ct===void 0&&(q===null?ct=i.TEXTURE0+O-1:ct=q);let vt=Z[ct];vt===void 0&&(vt={type:void 0,texture:void 0},Z[ct]=vt),(vt.type!==B||vt.texture!==at)&&(q!==ct&&(i.activeTexture(ct),q=ct),i.bindTexture(B,at||$[B]),vt.type=B,vt.texture=at)}function P(){let B=Z[q];B!==void 0&&B.type!==void 0&&(i.bindTexture(B.type,null),B.type=void 0,B.texture=void 0)}function E(){try{i.compressedTexImage2D(...arguments)}catch(B){console.error("THREE.WebGLState:",B)}}function H(){try{i.compressedTexImage3D(...arguments)}catch(B){console.error("THREE.WebGLState:",B)}}function J(){try{i.texSubImage2D(...arguments)}catch(B){console.error("THREE.WebGLState:",B)}}function nt(){try{i.texSubImage3D(...arguments)}catch(B){console.error("THREE.WebGLState:",B)}}function Y(){try{i.compressedTexSubImage2D(...arguments)}catch(B){console.error("THREE.WebGLState:",B)}}function Rt(){try{i.compressedTexSubImage3D(...arguments)}catch(B){console.error("THREE.WebGLState:",B)}}function lt(){try{i.texStorage2D(...arguments)}catch(B){console.error("THREE.WebGLState:",B)}}function At(){try{i.texStorage3D(...arguments)}catch(B){console.error("THREE.WebGLState:",B)}}function Et(){try{i.texImage2D(...arguments)}catch(B){console.error("THREE.WebGLState:",B)}}function ot(){try{i.texImage3D(...arguments)}catch(B){console.error("THREE.WebGLState:",B)}}function pt(B){Bt.equals(B)===!1&&(i.scissor(B.x,B.y,B.z,B.w),Bt.copy(B))}function Nt(B){ee.equals(B)===!1&&(i.viewport(B.x,B.y,B.z,B.w),ee.copy(B))}function Ct(B,at){let ct=c.get(at);ct===void 0&&(ct=new WeakMap,c.set(at,ct));let vt=ct.get(B);vt===void 0&&(vt=i.getUniformBlockIndex(at,B.name),ct.set(B,vt))}function ft(B,at){let vt=c.get(at).get(B);l.get(at)!==vt&&(i.uniformBlockBinding(at,vt,B.__bindingPointIndex),l.set(at,vt))}function Wt(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),o.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),u={},q=null,Z={},h={},d=new WeakMap,f=[],g=null,x=!1,m=null,p=null,y=null,M=null,_=null,S=null,v=null,w=new Ft(0,0,0),A=0,b=!1,T=null,C=null,I=null,L=null,D=null,Bt.set(0,0,i.canvas.width,i.canvas.height),ee.set(0,0,i.canvas.width,i.canvas.height),r.reset(),o.reset(),a.reset()}return{buffers:{color:r,depth:o,stencil:a},enable:et,disable:ht,bindFramebuffer:Dt,drawBuffers:St,useProgram:Yt,setBlending:pe,setMaterial:kt,setFlipSided:Pt,setCullFace:yt,setLineWidth:he,setPolygonOffset:Mt,setScissorTest:Ht,activeTexture:Oe,bindTexture:Ee,unbindTexture:P,compressedTexImage2D:E,compressedTexImage3D:H,texImage2D:Et,texImage3D:ot,updateUBOMapping:Ct,uniformBlockBinding:ft,texStorage2D:lt,texStorage3D:At,texSubImage2D:J,texSubImage3D:nt,compressedTexSubImage2D:Y,compressedTexSubImage3D:Rt,scissor:pt,viewport:Nt,reset:Wt}}function u_(i,t,e,n,s,r,o){let a=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new mt,u=new WeakMap,h,d=new WeakMap,f=!1;try{f=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function g(P,E){return f?new OffscreenCanvas(P,E):ys("canvas")}function x(P,E,H){let J=1,nt=Ee(P);if((nt.width>H||nt.height>H)&&(J=H/Math.max(nt.width,nt.height)),J<1)if(typeof HTMLImageElement<"u"&&P instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&P instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&P instanceof ImageBitmap||typeof VideoFrame<"u"&&P instanceof VideoFrame){let Y=Math.floor(J*nt.width),Rt=Math.floor(J*nt.height);h===void 0&&(h=g(Y,Rt));let lt=E?g(Y,Rt):h;return lt.width=Y,lt.height=Rt,lt.getContext("2d").drawImage(P,0,0,Y,Rt),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+nt.width+"x"+nt.height+") to ("+Y+"x"+Rt+")."),lt}else return"data"in P&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+nt.width+"x"+nt.height+")."),P;return P}function m(P){return P.generateMipmaps}function p(P){i.generateMipmap(P)}function y(P){return P.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:P.isWebGL3DRenderTarget?i.TEXTURE_3D:P.isWebGLArrayRenderTarget||P.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function M(P,E,H,J,nt=!1){if(P!==null){if(i[P]!==void 0)return i[P];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+P+"'")}let Y=E;if(E===i.RED&&(H===i.FLOAT&&(Y=i.R32F),H===i.HALF_FLOAT&&(Y=i.R16F),H===i.UNSIGNED_BYTE&&(Y=i.R8)),E===i.RED_INTEGER&&(H===i.UNSIGNED_BYTE&&(Y=i.R8UI),H===i.UNSIGNED_SHORT&&(Y=i.R16UI),H===i.UNSIGNED_INT&&(Y=i.R32UI),H===i.BYTE&&(Y=i.R8I),H===i.SHORT&&(Y=i.R16I),H===i.INT&&(Y=i.R32I)),E===i.RG&&(H===i.FLOAT&&(Y=i.RG32F),H===i.HALF_FLOAT&&(Y=i.RG16F),H===i.UNSIGNED_BYTE&&(Y=i.RG8)),E===i.RG_INTEGER&&(H===i.UNSIGNED_BYTE&&(Y=i.RG8UI),H===i.UNSIGNED_SHORT&&(Y=i.RG16UI),H===i.UNSIGNED_INT&&(Y=i.RG32UI),H===i.BYTE&&(Y=i.RG8I),H===i.SHORT&&(Y=i.RG16I),H===i.INT&&(Y=i.RG32I)),E===i.RGB_INTEGER&&(H===i.UNSIGNED_BYTE&&(Y=i.RGB8UI),H===i.UNSIGNED_SHORT&&(Y=i.RGB16UI),H===i.UNSIGNED_INT&&(Y=i.RGB32UI),H===i.BYTE&&(Y=i.RGB8I),H===i.SHORT&&(Y=i.RGB16I),H===i.INT&&(Y=i.RGB32I)),E===i.RGBA_INTEGER&&(H===i.UNSIGNED_BYTE&&(Y=i.RGBA8UI),H===i.UNSIGNED_SHORT&&(Y=i.RGBA16UI),H===i.UNSIGNED_INT&&(Y=i.RGBA32UI),H===i.BYTE&&(Y=i.RGBA8I),H===i.SHORT&&(Y=i.RGBA16I),H===i.INT&&(Y=i.RGBA32I)),E===i.RGB&&(H===i.UNSIGNED_INT_5_9_9_9_REV&&(Y=i.RGB9_E5),H===i.UNSIGNED_INT_10F_11F_11F_REV&&(Y=i.R11F_G11F_B10F)),E===i.RGBA){let Rt=nt?ar:te.getTransfer(J);H===i.FLOAT&&(Y=i.RGBA32F),H===i.HALF_FLOAT&&(Y=i.RGBA16F),H===i.UNSIGNED_BYTE&&(Y=Rt===oe?i.SRGB8_ALPHA8:i.RGBA8),H===i.UNSIGNED_SHORT_4_4_4_4&&(Y=i.RGBA4),H===i.UNSIGNED_SHORT_5_5_5_1&&(Y=i.RGB5_A1)}return(Y===i.R16F||Y===i.R32F||Y===i.RG16F||Y===i.RG32F||Y===i.RGBA16F||Y===i.RGBA32F)&&t.get("EXT_color_buffer_float"),Y}function _(P,E){let H;return P?E===null||E===Vn||E===Is?H=i.DEPTH24_STENCIL8:E===je?H=i.DEPTH32F_STENCIL8:E===Rs&&(H=i.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):E===null||E===Vn||E===Is?H=i.DEPTH_COMPONENT24:E===je?H=i.DEPTH_COMPONENT32F:E===Rs&&(H=i.DEPTH_COMPONENT16),H}function S(P,E){return m(P)===!0||P.isFramebufferTexture&&P.minFilter!==sn&&P.minFilter!==we?Math.log2(Math.max(E.width,E.height))+1:P.mipmaps!==void 0&&P.mipmaps.length>0?P.mipmaps.length:P.isCompressedTexture&&Array.isArray(P.image)?E.mipmaps.length:1}function v(P){let E=P.target;E.removeEventListener("dispose",v),A(E),E.isVideoTexture&&u.delete(E)}function w(P){let E=P.target;E.removeEventListener("dispose",w),T(E)}function A(P){let E=n.get(P);if(E.__webglInit===void 0)return;let H=P.source,J=d.get(H);if(J){let nt=J[E.__cacheKey];nt.usedTimes--,nt.usedTimes===0&&b(P),Object.keys(J).length===0&&d.delete(H)}n.remove(P)}function b(P){let E=n.get(P);i.deleteTexture(E.__webglTexture);let H=P.source,J=d.get(H);delete J[E.__cacheKey],o.memory.textures--}function T(P){let E=n.get(P);if(P.depthTexture&&(P.depthTexture.dispose(),n.remove(P.depthTexture)),P.isWebGLCubeRenderTarget)for(let J=0;J<6;J++){if(Array.isArray(E.__webglFramebuffer[J]))for(let nt=0;nt<E.__webglFramebuffer[J].length;nt++)i.deleteFramebuffer(E.__webglFramebuffer[J][nt]);else i.deleteFramebuffer(E.__webglFramebuffer[J]);E.__webglDepthbuffer&&i.deleteRenderbuffer(E.__webglDepthbuffer[J])}else{if(Array.isArray(E.__webglFramebuffer))for(let J=0;J<E.__webglFramebuffer.length;J++)i.deleteFramebuffer(E.__webglFramebuffer[J]);else i.deleteFramebuffer(E.__webglFramebuffer);if(E.__webglDepthbuffer&&i.deleteRenderbuffer(E.__webglDepthbuffer),E.__webglMultisampledFramebuffer&&i.deleteFramebuffer(E.__webglMultisampledFramebuffer),E.__webglColorRenderbuffer)for(let J=0;J<E.__webglColorRenderbuffer.length;J++)E.__webglColorRenderbuffer[J]&&i.deleteRenderbuffer(E.__webglColorRenderbuffer[J]);E.__webglDepthRenderbuffer&&i.deleteRenderbuffer(E.__webglDepthRenderbuffer)}let H=P.textures;for(let J=0,nt=H.length;J<nt;J++){let Y=n.get(H[J]);Y.__webglTexture&&(i.deleteTexture(Y.__webglTexture),o.memory.textures--),n.remove(H[J])}n.remove(P)}let C=0;function I(){C=0}function L(){let P=C;return P>=s.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+P+" texture units while this GPU supports only "+s.maxTextures),C+=1,P}function D(P){let E=[];return E.push(P.wrapS),E.push(P.wrapT),E.push(P.wrapR||0),E.push(P.magFilter),E.push(P.minFilter),E.push(P.anisotropy),E.push(P.internalFormat),E.push(P.format),E.push(P.type),E.push(P.generateMipmaps),E.push(P.premultiplyAlpha),E.push(P.flipY),E.push(P.unpackAlignment),E.push(P.colorSpace),E.join()}function O(P,E){let H=n.get(P);if(P.isVideoTexture&&Ht(P),P.isRenderTargetTexture===!1&&P.isExternalTexture!==!0&&P.version>0&&H.__version!==P.version){let J=P.image;if(J===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(J.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{$(H,P,E);return}}else P.isExternalTexture&&(H.__webglTexture=P.sourceTexture?P.sourceTexture:null);e.bindTexture(i.TEXTURE_2D,H.__webglTexture,i.TEXTURE0+E)}function N(P,E){let H=n.get(P);if(P.isRenderTargetTexture===!1&&P.version>0&&H.__version!==P.version){$(H,P,E);return}e.bindTexture(i.TEXTURE_2D_ARRAY,H.__webglTexture,i.TEXTURE0+E)}function G(P,E){let H=n.get(P);if(P.isRenderTargetTexture===!1&&P.version>0&&H.__version!==P.version){$(H,P,E);return}e.bindTexture(i.TEXTURE_3D,H.__webglTexture,i.TEXTURE0+E)}function V(P,E){let H=n.get(P);if(P.version>0&&H.__version!==P.version){et(H,P,E);return}e.bindTexture(i.TEXTURE_CUBE_MAP,H.__webglTexture,i.TEXTURE0+E)}let q={[Bi]:i.REPEAT,[On]:i.CLAMP_TO_EDGE,[Po]:i.MIRRORED_REPEAT},Z={[sn]:i.NEAREST,[Eu]:i.NEAREST_MIPMAP_NEAREST,[Or]:i.NEAREST_MIPMAP_LINEAR,[we]:i.LINEAR,[ga]:i.LINEAR_MIPMAP_NEAREST,[ci]:i.LINEAR_MIPMAP_LINEAR},it={[Pu]:i.NEVER,[Ou]:i.ALWAYS,[Lu]:i.LESS,[wc]:i.LEQUAL,[Du]:i.EQUAL,[Fu]:i.GEQUAL,[Uu]:i.GREATER,[Nu]:i.NOTEQUAL};function xt(P,E){if(E.type===je&&t.has("OES_texture_float_linear")===!1&&(E.magFilter===we||E.magFilter===ga||E.magFilter===Or||E.magFilter===ci||E.minFilter===we||E.minFilter===ga||E.minFilter===Or||E.minFilter===ci)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(P,i.TEXTURE_WRAP_S,q[E.wrapS]),i.texParameteri(P,i.TEXTURE_WRAP_T,q[E.wrapT]),(P===i.TEXTURE_3D||P===i.TEXTURE_2D_ARRAY)&&i.texParameteri(P,i.TEXTURE_WRAP_R,q[E.wrapR]),i.texParameteri(P,i.TEXTURE_MAG_FILTER,Z[E.magFilter]),i.texParameteri(P,i.TEXTURE_MIN_FILTER,Z[E.minFilter]),E.compareFunction&&(i.texParameteri(P,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(P,i.TEXTURE_COMPARE_FUNC,it[E.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(E.magFilter===sn||E.minFilter!==Or&&E.minFilter!==ci||E.type===je&&t.has("OES_texture_float_linear")===!1)return;if(E.anisotropy>1||n.get(E).__currentAnisotropy){let H=t.get("EXT_texture_filter_anisotropic");i.texParameterf(P,H.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(E.anisotropy,s.getMaxAnisotropy())),n.get(E).__currentAnisotropy=E.anisotropy}}}function Bt(P,E){let H=!1;P.__webglInit===void 0&&(P.__webglInit=!0,E.addEventListener("dispose",v));let J=E.source,nt=d.get(J);nt===void 0&&(nt={},d.set(J,nt));let Y=D(E);if(Y!==P.__cacheKey){nt[Y]===void 0&&(nt[Y]={texture:i.createTexture(),usedTimes:0},o.memory.textures++,H=!0),nt[Y].usedTimes++;let Rt=nt[P.__cacheKey];Rt!==void 0&&(nt[P.__cacheKey].usedTimes--,Rt.usedTimes===0&&b(E)),P.__cacheKey=Y,P.__webglTexture=nt[Y].texture}return H}function ee(P,E,H){return Math.floor(Math.floor(P/H)/E)}function Zt(P,E,H,J){let Y=P.updateRanges;if(Y.length===0)e.texSubImage2D(i.TEXTURE_2D,0,0,0,E.width,E.height,H,J,E.data);else{Y.sort((ot,pt)=>ot.start-pt.start);let Rt=0;for(let ot=1;ot<Y.length;ot++){let pt=Y[Rt],Nt=Y[ot],Ct=pt.start+pt.count,ft=ee(Nt.start,E.width,4),Wt=ee(pt.start,E.width,4);Nt.start<=Ct+1&&ft===Wt&&ee(Nt.start+Nt.count-1,E.width,4)===ft?pt.count=Math.max(pt.count,Nt.start+Nt.count-pt.start):(++Rt,Y[Rt]=Nt)}Y.length=Rt+1;let lt=i.getParameter(i.UNPACK_ROW_LENGTH),At=i.getParameter(i.UNPACK_SKIP_PIXELS),Et=i.getParameter(i.UNPACK_SKIP_ROWS);i.pixelStorei(i.UNPACK_ROW_LENGTH,E.width);for(let ot=0,pt=Y.length;ot<pt;ot++){let Nt=Y[ot],Ct=Math.floor(Nt.start/4),ft=Math.ceil(Nt.count/4),Wt=Ct%E.width,B=Math.floor(Ct/E.width),at=ft,ct=1;i.pixelStorei(i.UNPACK_SKIP_PIXELS,Wt),i.pixelStorei(i.UNPACK_SKIP_ROWS,B),e.texSubImage2D(i.TEXTURE_2D,0,Wt,B,at,ct,H,J,E.data)}P.clearUpdateRanges(),i.pixelStorei(i.UNPACK_ROW_LENGTH,lt),i.pixelStorei(i.UNPACK_SKIP_PIXELS,At),i.pixelStorei(i.UNPACK_SKIP_ROWS,Et)}}function $(P,E,H){let J=i.TEXTURE_2D;(E.isDataArrayTexture||E.isCompressedArrayTexture)&&(J=i.TEXTURE_2D_ARRAY),E.isData3DTexture&&(J=i.TEXTURE_3D);let nt=Bt(P,E),Y=E.source;e.bindTexture(J,P.__webglTexture,i.TEXTURE0+H);let Rt=n.get(Y);if(Y.version!==Rt.__version||nt===!0){e.activeTexture(i.TEXTURE0+H);let lt=te.getPrimaries(te.workingColorSpace),At=E.colorSpace===hi?null:te.getPrimaries(E.colorSpace),Et=E.colorSpace===hi||lt===At?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,E.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,E.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,E.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,Et);let ot=x(E.image,!1,s.maxTextureSize);ot=Oe(E,ot);let pt=r.convert(E.format,E.colorSpace),Nt=r.convert(E.type),Ct=M(E.internalFormat,pt,Nt,E.colorSpace,E.isVideoTexture);xt(J,E);let ft,Wt=E.mipmaps,B=E.isVideoTexture!==!0,at=Rt.__version===void 0||nt===!0,ct=Y.dataReady,vt=S(E,ot);if(E.isDepthTexture)Ct=_(E.format===Ps,E.type),at&&(B?e.texStorage2D(i.TEXTURE_2D,1,Ct,ot.width,ot.height):e.texImage2D(i.TEXTURE_2D,0,Ct,ot.width,ot.height,0,pt,Nt,null));else if(E.isDataTexture)if(Wt.length>0){B&&at&&e.texStorage2D(i.TEXTURE_2D,vt,Ct,Wt[0].width,Wt[0].height);for(let st=0,j=Wt.length;st<j;st++)ft=Wt[st],B?ct&&e.texSubImage2D(i.TEXTURE_2D,st,0,0,ft.width,ft.height,pt,Nt,ft.data):e.texImage2D(i.TEXTURE_2D,st,Ct,ft.width,ft.height,0,pt,Nt,ft.data);E.generateMipmaps=!1}else B?(at&&e.texStorage2D(i.TEXTURE_2D,vt,Ct,ot.width,ot.height),ct&&Zt(E,ot,pt,Nt)):e.texImage2D(i.TEXTURE_2D,0,Ct,ot.width,ot.height,0,pt,Nt,ot.data);else if(E.isCompressedTexture)if(E.isCompressedArrayTexture){B&&at&&e.texStorage3D(i.TEXTURE_2D_ARRAY,vt,Ct,Wt[0].width,Wt[0].height,ot.depth);for(let st=0,j=Wt.length;st<j;st++)if(ft=Wt[st],E.format!==Sn)if(pt!==null)if(B){if(ct)if(E.layerUpdates.size>0){let wt=Dc(ft.width,ft.height,E.format,E.type);for(let Vt of E.layerUpdates){let me=ft.data.subarray(Vt*wt/ft.data.BYTES_PER_ELEMENT,(Vt+1)*wt/ft.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,st,0,0,Vt,ft.width,ft.height,1,pt,me)}E.clearLayerUpdates()}else e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,st,0,0,0,ft.width,ft.height,ot.depth,pt,ft.data)}else e.compressedTexImage3D(i.TEXTURE_2D_ARRAY,st,Ct,ft.width,ft.height,ot.depth,0,ft.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else B?ct&&e.texSubImage3D(i.TEXTURE_2D_ARRAY,st,0,0,0,ft.width,ft.height,ot.depth,pt,Nt,ft.data):e.texImage3D(i.TEXTURE_2D_ARRAY,st,Ct,ft.width,ft.height,ot.depth,0,pt,Nt,ft.data)}else{B&&at&&e.texStorage2D(i.TEXTURE_2D,vt,Ct,Wt[0].width,Wt[0].height);for(let st=0,j=Wt.length;st<j;st++)ft=Wt[st],E.format!==Sn?pt!==null?B?ct&&e.compressedTexSubImage2D(i.TEXTURE_2D,st,0,0,ft.width,ft.height,pt,ft.data):e.compressedTexImage2D(i.TEXTURE_2D,st,Ct,ft.width,ft.height,0,ft.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):B?ct&&e.texSubImage2D(i.TEXTURE_2D,st,0,0,ft.width,ft.height,pt,Nt,ft.data):e.texImage2D(i.TEXTURE_2D,st,Ct,ft.width,ft.height,0,pt,Nt,ft.data)}else if(E.isDataArrayTexture)if(B){if(at&&e.texStorage3D(i.TEXTURE_2D_ARRAY,vt,Ct,ot.width,ot.height,ot.depth),ct)if(E.layerUpdates.size>0){let st=Dc(ot.width,ot.height,E.format,E.type);for(let j of E.layerUpdates){let wt=ot.data.subarray(j*st/ot.data.BYTES_PER_ELEMENT,(j+1)*st/ot.data.BYTES_PER_ELEMENT);e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,j,ot.width,ot.height,1,pt,Nt,wt)}E.clearLayerUpdates()}else e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,ot.width,ot.height,ot.depth,pt,Nt,ot.data)}else e.texImage3D(i.TEXTURE_2D_ARRAY,0,Ct,ot.width,ot.height,ot.depth,0,pt,Nt,ot.data);else if(E.isData3DTexture)B?(at&&e.texStorage3D(i.TEXTURE_3D,vt,Ct,ot.width,ot.height,ot.depth),ct&&e.texSubImage3D(i.TEXTURE_3D,0,0,0,0,ot.width,ot.height,ot.depth,pt,Nt,ot.data)):e.texImage3D(i.TEXTURE_3D,0,Ct,ot.width,ot.height,ot.depth,0,pt,Nt,ot.data);else if(E.isFramebufferTexture){if(at)if(B)e.texStorage2D(i.TEXTURE_2D,vt,Ct,ot.width,ot.height);else{let st=ot.width,j=ot.height;for(let wt=0;wt<vt;wt++)e.texImage2D(i.TEXTURE_2D,wt,Ct,st,j,0,pt,Nt,null),st>>=1,j>>=1}}else if(Wt.length>0){if(B&&at){let st=Ee(Wt[0]);e.texStorage2D(i.TEXTURE_2D,vt,Ct,st.width,st.height)}for(let st=0,j=Wt.length;st<j;st++)ft=Wt[st],B?ct&&e.texSubImage2D(i.TEXTURE_2D,st,0,0,pt,Nt,ft):e.texImage2D(i.TEXTURE_2D,st,Ct,pt,Nt,ft);E.generateMipmaps=!1}else if(B){if(at){let st=Ee(ot);e.texStorage2D(i.TEXTURE_2D,vt,Ct,st.width,st.height)}ct&&e.texSubImage2D(i.TEXTURE_2D,0,0,0,pt,Nt,ot)}else e.texImage2D(i.TEXTURE_2D,0,Ct,pt,Nt,ot);m(E)&&p(J),Rt.__version=Y.version,E.onUpdate&&E.onUpdate(E)}P.__version=E.version}function et(P,E,H){if(E.image.length!==6)return;let J=Bt(P,E),nt=E.source;e.bindTexture(i.TEXTURE_CUBE_MAP,P.__webglTexture,i.TEXTURE0+H);let Y=n.get(nt);if(nt.version!==Y.__version||J===!0){e.activeTexture(i.TEXTURE0+H);let Rt=te.getPrimaries(te.workingColorSpace),lt=E.colorSpace===hi?null:te.getPrimaries(E.colorSpace),At=E.colorSpace===hi||Rt===lt?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,E.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,E.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,E.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,At);let Et=E.isCompressedTexture||E.image[0].isCompressedTexture,ot=E.image[0]&&E.image[0].isDataTexture,pt=[];for(let j=0;j<6;j++)!Et&&!ot?pt[j]=x(E.image[j],!0,s.maxCubemapSize):pt[j]=ot?E.image[j].image:E.image[j],pt[j]=Oe(E,pt[j]);let Nt=pt[0],Ct=r.convert(E.format,E.colorSpace),ft=r.convert(E.type),Wt=M(E.internalFormat,Ct,ft,E.colorSpace),B=E.isVideoTexture!==!0,at=Y.__version===void 0||J===!0,ct=nt.dataReady,vt=S(E,Nt);xt(i.TEXTURE_CUBE_MAP,E);let st;if(Et){B&&at&&e.texStorage2D(i.TEXTURE_CUBE_MAP,vt,Wt,Nt.width,Nt.height);for(let j=0;j<6;j++){st=pt[j].mipmaps;for(let wt=0;wt<st.length;wt++){let Vt=st[wt];E.format!==Sn?Ct!==null?B?ct&&e.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,wt,0,0,Vt.width,Vt.height,Ct,Vt.data):e.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,wt,Wt,Vt.width,Vt.height,0,Vt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):B?ct&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,wt,0,0,Vt.width,Vt.height,Ct,ft,Vt.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,wt,Wt,Vt.width,Vt.height,0,Ct,ft,Vt.data)}}}else{if(st=E.mipmaps,B&&at){st.length>0&&vt++;let j=Ee(pt[0]);e.texStorage2D(i.TEXTURE_CUBE_MAP,vt,Wt,j.width,j.height)}for(let j=0;j<6;j++)if(ot){B?ct&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,0,0,0,pt[j].width,pt[j].height,Ct,ft,pt[j].data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,0,Wt,pt[j].width,pt[j].height,0,Ct,ft,pt[j].data);for(let wt=0;wt<st.length;wt++){let me=st[wt].image[j].image;B?ct&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,wt+1,0,0,me.width,me.height,Ct,ft,me.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,wt+1,Wt,me.width,me.height,0,Ct,ft,me.data)}}else{B?ct&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,0,0,0,Ct,ft,pt[j]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,0,Wt,Ct,ft,pt[j]);for(let wt=0;wt<st.length;wt++){let Vt=st[wt];B?ct&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,wt+1,0,0,Ct,ft,Vt.image[j]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,wt+1,Wt,Ct,ft,Vt.image[j])}}}m(E)&&p(i.TEXTURE_CUBE_MAP),Y.__version=nt.version,E.onUpdate&&E.onUpdate(E)}P.__version=E.version}function ht(P,E,H,J,nt,Y){let Rt=r.convert(H.format,H.colorSpace),lt=r.convert(H.type),At=M(H.internalFormat,Rt,lt,H.colorSpace),Et=n.get(E),ot=n.get(H);if(ot.__renderTarget=E,!Et.__hasExternalTextures){let pt=Math.max(1,E.width>>Y),Nt=Math.max(1,E.height>>Y);nt===i.TEXTURE_3D||nt===i.TEXTURE_2D_ARRAY?e.texImage3D(nt,Y,At,pt,Nt,E.depth,0,Rt,lt,null):e.texImage2D(nt,Y,At,pt,Nt,0,Rt,lt,null)}e.bindFramebuffer(i.FRAMEBUFFER,P),Mt(E)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,J,nt,ot.__webglTexture,0,he(E)):(nt===i.TEXTURE_2D||nt>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&nt<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,J,nt,ot.__webglTexture,Y),e.bindFramebuffer(i.FRAMEBUFFER,null)}function Dt(P,E,H){if(i.bindRenderbuffer(i.RENDERBUFFER,P),E.depthBuffer){let J=E.depthTexture,nt=J&&J.isDepthTexture?J.type:null,Y=_(E.stencilBuffer,nt),Rt=E.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,lt=he(E);Mt(E)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,lt,Y,E.width,E.height):H?i.renderbufferStorageMultisample(i.RENDERBUFFER,lt,Y,E.width,E.height):i.renderbufferStorage(i.RENDERBUFFER,Y,E.width,E.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,Rt,i.RENDERBUFFER,P)}else{let J=E.textures;for(let nt=0;nt<J.length;nt++){let Y=J[nt],Rt=r.convert(Y.format,Y.colorSpace),lt=r.convert(Y.type),At=M(Y.internalFormat,Rt,lt,Y.colorSpace),Et=he(E);H&&Mt(E)===!1?i.renderbufferStorageMultisample(i.RENDERBUFFER,Et,At,E.width,E.height):Mt(E)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,Et,At,E.width,E.height):i.renderbufferStorage(i.RENDERBUFFER,At,E.width,E.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function St(P,E){if(E&&E.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(e.bindFramebuffer(i.FRAMEBUFFER,P),!(E.depthTexture&&E.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");let J=n.get(E.depthTexture);J.__renderTarget=E,(!J.__webglTexture||E.depthTexture.image.width!==E.width||E.depthTexture.image.height!==E.height)&&(E.depthTexture.image.width=E.width,E.depthTexture.image.height=E.height,E.depthTexture.needsUpdate=!0),O(E.depthTexture,0);let nt=J.__webglTexture,Y=he(E);if(E.depthTexture.format===vs)Mt(E)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,nt,0,Y):i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,nt,0);else if(E.depthTexture.format===Ps)Mt(E)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,i.DEPTH_STENCIL_ATTACHMENT,i.TEXTURE_2D,nt,0,Y):i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_STENCIL_ATTACHMENT,i.TEXTURE_2D,nt,0);else throw new Error("Unknown depthTexture format")}function Yt(P){let E=n.get(P),H=P.isWebGLCubeRenderTarget===!0;if(E.__boundDepthTexture!==P.depthTexture){let J=P.depthTexture;if(E.__depthDisposeCallback&&E.__depthDisposeCallback(),J){let nt=()=>{delete E.__boundDepthTexture,delete E.__depthDisposeCallback,J.removeEventListener("dispose",nt)};J.addEventListener("dispose",nt),E.__depthDisposeCallback=nt}E.__boundDepthTexture=J}if(P.depthTexture&&!E.__autoAllocateDepthBuffer){if(H)throw new Error("target.depthTexture not supported in Cube render targets");let J=P.texture.mipmaps;J&&J.length>0?St(E.__webglFramebuffer[0],P):St(E.__webglFramebuffer,P)}else if(H){E.__webglDepthbuffer=[];for(let J=0;J<6;J++)if(e.bindFramebuffer(i.FRAMEBUFFER,E.__webglFramebuffer[J]),E.__webglDepthbuffer[J]===void 0)E.__webglDepthbuffer[J]=i.createRenderbuffer(),Dt(E.__webglDepthbuffer[J],P,!1);else{let nt=P.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Y=E.__webglDepthbuffer[J];i.bindRenderbuffer(i.RENDERBUFFER,Y),i.framebufferRenderbuffer(i.FRAMEBUFFER,nt,i.RENDERBUFFER,Y)}}else{let J=P.texture.mipmaps;if(J&&J.length>0?e.bindFramebuffer(i.FRAMEBUFFER,E.__webglFramebuffer[0]):e.bindFramebuffer(i.FRAMEBUFFER,E.__webglFramebuffer),E.__webglDepthbuffer===void 0)E.__webglDepthbuffer=i.createRenderbuffer(),Dt(E.__webglDepthbuffer,P,!1);else{let nt=P.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Y=E.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,Y),i.framebufferRenderbuffer(i.FRAMEBUFFER,nt,i.RENDERBUFFER,Y)}}e.bindFramebuffer(i.FRAMEBUFFER,null)}function Fe(P,E,H){let J=n.get(P);E!==void 0&&ht(J.__webglFramebuffer,P,P.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),H!==void 0&&Yt(P)}function F(P){let E=P.texture,H=n.get(P),J=n.get(E);P.addEventListener("dispose",w);let nt=P.textures,Y=P.isWebGLCubeRenderTarget===!0,Rt=nt.length>1;if(Rt||(J.__webglTexture===void 0&&(J.__webglTexture=i.createTexture()),J.__version=E.version,o.memory.textures++),Y){H.__webglFramebuffer=[];for(let lt=0;lt<6;lt++)if(E.mipmaps&&E.mipmaps.length>0){H.__webglFramebuffer[lt]=[];for(let At=0;At<E.mipmaps.length;At++)H.__webglFramebuffer[lt][At]=i.createFramebuffer()}else H.__webglFramebuffer[lt]=i.createFramebuffer()}else{if(E.mipmaps&&E.mipmaps.length>0){H.__webglFramebuffer=[];for(let lt=0;lt<E.mipmaps.length;lt++)H.__webglFramebuffer[lt]=i.createFramebuffer()}else H.__webglFramebuffer=i.createFramebuffer();if(Rt)for(let lt=0,At=nt.length;lt<At;lt++){let Et=n.get(nt[lt]);Et.__webglTexture===void 0&&(Et.__webglTexture=i.createTexture(),o.memory.textures++)}if(P.samples>0&&Mt(P)===!1){H.__webglMultisampledFramebuffer=i.createFramebuffer(),H.__webglColorRenderbuffer=[],e.bindFramebuffer(i.FRAMEBUFFER,H.__webglMultisampledFramebuffer);for(let lt=0;lt<nt.length;lt++){let At=nt[lt];H.__webglColorRenderbuffer[lt]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,H.__webglColorRenderbuffer[lt]);let Et=r.convert(At.format,At.colorSpace),ot=r.convert(At.type),pt=M(At.internalFormat,Et,ot,At.colorSpace,P.isXRRenderTarget===!0),Nt=he(P);i.renderbufferStorageMultisample(i.RENDERBUFFER,Nt,pt,P.width,P.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+lt,i.RENDERBUFFER,H.__webglColorRenderbuffer[lt])}i.bindRenderbuffer(i.RENDERBUFFER,null),P.depthBuffer&&(H.__webglDepthRenderbuffer=i.createRenderbuffer(),Dt(H.__webglDepthRenderbuffer,P,!0)),e.bindFramebuffer(i.FRAMEBUFFER,null)}}if(Y){e.bindTexture(i.TEXTURE_CUBE_MAP,J.__webglTexture),xt(i.TEXTURE_CUBE_MAP,E);for(let lt=0;lt<6;lt++)if(E.mipmaps&&E.mipmaps.length>0)for(let At=0;At<E.mipmaps.length;At++)ht(H.__webglFramebuffer[lt][At],P,E,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+lt,At);else ht(H.__webglFramebuffer[lt],P,E,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+lt,0);m(E)&&p(i.TEXTURE_CUBE_MAP),e.unbindTexture()}else if(Rt){for(let lt=0,At=nt.length;lt<At;lt++){let Et=nt[lt],ot=n.get(Et),pt=i.TEXTURE_2D;(P.isWebGL3DRenderTarget||P.isWebGLArrayRenderTarget)&&(pt=P.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),e.bindTexture(pt,ot.__webglTexture),xt(pt,Et),ht(H.__webglFramebuffer,P,Et,i.COLOR_ATTACHMENT0+lt,pt,0),m(Et)&&p(pt)}e.unbindTexture()}else{let lt=i.TEXTURE_2D;if((P.isWebGL3DRenderTarget||P.isWebGLArrayRenderTarget)&&(lt=P.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),e.bindTexture(lt,J.__webglTexture),xt(lt,E),E.mipmaps&&E.mipmaps.length>0)for(let At=0;At<E.mipmaps.length;At++)ht(H.__webglFramebuffer[At],P,E,i.COLOR_ATTACHMENT0,lt,At);else ht(H.__webglFramebuffer,P,E,i.COLOR_ATTACHMENT0,lt,0);m(E)&&p(lt),e.unbindTexture()}P.depthBuffer&&Yt(P)}function pe(P){let E=P.textures;for(let H=0,J=E.length;H<J;H++){let nt=E[H];if(m(nt)){let Y=y(P),Rt=n.get(nt).__webglTexture;e.bindTexture(Y,Rt),p(Y),e.unbindTexture()}}}let kt=[],Pt=[];function yt(P){if(P.samples>0){if(Mt(P)===!1){let E=P.textures,H=P.width,J=P.height,nt=i.COLOR_BUFFER_BIT,Y=P.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Rt=n.get(P),lt=E.length>1;if(lt)for(let Et=0;Et<E.length;Et++)e.bindFramebuffer(i.FRAMEBUFFER,Rt.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+Et,i.RENDERBUFFER,null),e.bindFramebuffer(i.FRAMEBUFFER,Rt.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+Et,i.TEXTURE_2D,null,0);e.bindFramebuffer(i.READ_FRAMEBUFFER,Rt.__webglMultisampledFramebuffer);let At=P.texture.mipmaps;At&&At.length>0?e.bindFramebuffer(i.DRAW_FRAMEBUFFER,Rt.__webglFramebuffer[0]):e.bindFramebuffer(i.DRAW_FRAMEBUFFER,Rt.__webglFramebuffer);for(let Et=0;Et<E.length;Et++){if(P.resolveDepthBuffer&&(P.depthBuffer&&(nt|=i.DEPTH_BUFFER_BIT),P.stencilBuffer&&P.resolveStencilBuffer&&(nt|=i.STENCIL_BUFFER_BIT)),lt){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,Rt.__webglColorRenderbuffer[Et]);let ot=n.get(E[Et]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,ot,0)}i.blitFramebuffer(0,0,H,J,0,0,H,J,nt,i.NEAREST),l===!0&&(kt.length=0,Pt.length=0,kt.push(i.COLOR_ATTACHMENT0+Et),P.depthBuffer&&P.resolveDepthBuffer===!1&&(kt.push(Y),Pt.push(Y),i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,Pt)),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,kt))}if(e.bindFramebuffer(i.READ_FRAMEBUFFER,null),e.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),lt)for(let Et=0;Et<E.length;Et++){e.bindFramebuffer(i.FRAMEBUFFER,Rt.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+Et,i.RENDERBUFFER,Rt.__webglColorRenderbuffer[Et]);let ot=n.get(E[Et]).__webglTexture;e.bindFramebuffer(i.FRAMEBUFFER,Rt.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+Et,i.TEXTURE_2D,ot,0)}e.bindFramebuffer(i.DRAW_FRAMEBUFFER,Rt.__webglMultisampledFramebuffer)}else if(P.depthBuffer&&P.resolveDepthBuffer===!1&&l){let E=P.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[E])}}}function he(P){return Math.min(s.maxSamples,P.samples)}function Mt(P){let E=n.get(P);return P.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&E.__useRenderToTexture!==!1}function Ht(P){let E=o.render.frame;u.get(P)!==E&&(u.set(P,E),P.update())}function Oe(P,E){let H=P.colorSpace,J=P.format,nt=P.type;return P.isCompressedTexture===!0||P.isVideoTexture===!0||H!==si&&H!==hi&&(te.getTransfer(H)===oe?(J!==Sn||nt!==Dn)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",H)),E}function Ee(P){return typeof HTMLImageElement<"u"&&P instanceof HTMLImageElement?(c.width=P.naturalWidth||P.width,c.height=P.naturalHeight||P.height):typeof VideoFrame<"u"&&P instanceof VideoFrame?(c.width=P.displayWidth,c.height=P.displayHeight):(c.width=P.width,c.height=P.height),c}this.allocateTextureUnit=L,this.resetTextureUnits=I,this.setTexture2D=O,this.setTexture2DArray=N,this.setTexture3D=G,this.setTextureCube=V,this.rebindTextures=Fe,this.setupRenderTarget=F,this.updateRenderTargetMipmap=pe,this.updateMultisampleRenderTarget=yt,this.setupDepthRenderbuffer=Yt,this.setupFrameBufferTexture=ht,this.useMultisampledRTT=Mt}function f_(i,t){function e(n,s=hi){let r,o=te.getTransfer(s);if(n===Dn)return i.UNSIGNED_BYTE;if(n===_a)return i.UNSIGNED_SHORT_4_4_4_4;if(n===va)return i.UNSIGNED_SHORT_5_5_5_1;if(n===_c)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===vc)return i.UNSIGNED_INT_10F_11F_11F_REV;if(n===gc)return i.BYTE;if(n===xc)return i.SHORT;if(n===Rs)return i.UNSIGNED_SHORT;if(n===xa)return i.INT;if(n===Vn)return i.UNSIGNED_INT;if(n===je)return i.FLOAT;if(n===qe)return i.HALF_FLOAT;if(n===yc)return i.ALPHA;if(n===Mc)return i.RGB;if(n===Sn)return i.RGBA;if(n===vs)return i.DEPTH_COMPONENT;if(n===Ps)return i.DEPTH_STENCIL;if(n===ya)return i.RED;if(n===Ma)return i.RED_INTEGER;if(n===bc)return i.RG;if(n===ba)return i.RG_INTEGER;if(n===Sa)return i.RGBA_INTEGER;if(n===Br||n===zr||n===kr||n===Vr)if(o===oe)if(r=t.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===Br)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===zr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===kr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===Vr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=t.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===Br)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===zr)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===kr)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===Vr)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===wa||n===Ta||n===Aa||n===Ea)if(r=t.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===wa)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===Ta)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Aa)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===Ea)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===Ca||n===Ra||n===Ia)if(r=t.get("WEBGL_compressed_texture_etc"),r!==null){if(n===Ca||n===Ra)return o===oe?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===Ia)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(n===Pa||n===La||n===Da||n===Ua||n===Na||n===Fa||n===Oa||n===Ba||n===za||n===ka||n===Va||n===Ha||n===Ga||n===Wa)if(r=t.get("WEBGL_compressed_texture_astc"),r!==null){if(n===Pa)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===La)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===Da)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===Ua)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===Na)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===Fa)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===Oa)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===Ba)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===za)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===ka)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===Va)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===Ha)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===Ga)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===Wa)return o===oe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===Xa||n===qa||n===Ya)if(r=t.get("EXT_texture_compression_bptc"),r!==null){if(n===Xa)return o===oe?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===qa)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===Ya)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===Za||n===$a||n===Ja||n===Ka)if(r=t.get("EXT_texture_compression_rgtc"),r!==null){if(n===Za)return r.COMPRESSED_RED_RGTC1_EXT;if(n===$a)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===Ja)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===Ka)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===Is?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:e}}var d_=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,p_=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,qc=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e){if(this.texture===null){let n=new br(t.texture);(t.depthNear!==e.depthNear||t.depthFar!==e.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=n}}getMesh(t){if(this.texture!==null&&this.mesh===null){let e=t.cameras[0].viewport,n=new ge({vertexShader:d_,fragmentShader:p_,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new Te(new bn(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Yc=class extends ri{constructor(t,e){super();let n=this,s=null,r=1,o=null,a="local-floor",l=1,c=null,u=null,h=null,d=null,f=null,g=null,x=typeof XRWebGLBinding<"u",m=new qc,p={},y=e.getContextAttributes(),M=null,_=null,S=[],v=[],w=new mt,A=null,b=new ze;b.viewport=new Kt;let T=new ze;T.viewport=new Kt;let C=[b,T],I=new ra,L=null,D=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function($){let et=S[$];return et===void 0&&(et=new Ss,S[$]=et),et.getTargetRaySpace()},this.getControllerGrip=function($){let et=S[$];return et===void 0&&(et=new Ss,S[$]=et),et.getGripSpace()},this.getHand=function($){let et=S[$];return et===void 0&&(et=new Ss,S[$]=et),et.getHandSpace()};function O($){let et=v.indexOf($.inputSource);if(et===-1)return;let ht=S[et];ht!==void 0&&(ht.update($.inputSource,$.frame,c||o),ht.dispatchEvent({type:$.type,data:$.inputSource}))}function N(){s.removeEventListener("select",O),s.removeEventListener("selectstart",O),s.removeEventListener("selectend",O),s.removeEventListener("squeeze",O),s.removeEventListener("squeezestart",O),s.removeEventListener("squeezeend",O),s.removeEventListener("end",N),s.removeEventListener("inputsourceschange",G);for(let $=0;$<S.length;$++){let et=v[$];et!==null&&(v[$]=null,S[$].disconnect(et))}L=null,D=null,m.reset();for(let $ in p)delete p[$];t.setRenderTarget(M),f=null,d=null,h=null,s=null,_=null,Zt.stop(),n.isPresenting=!1,t.setPixelRatio(A),t.setSize(w.width,w.height,!1),n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function($){r=$,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function($){a=$,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||o},this.setReferenceSpace=function($){c=$},this.getBaseLayer=function(){return d!==null?d:f},this.getBinding=function(){return h===null&&x&&(h=new XRWebGLBinding(s,e)),h},this.getFrame=function(){return g},this.getSession=function(){return s},this.setSession=async function($){if(s=$,s!==null){if(M=t.getRenderTarget(),s.addEventListener("select",O),s.addEventListener("selectstart",O),s.addEventListener("selectend",O),s.addEventListener("squeeze",O),s.addEventListener("squeezestart",O),s.addEventListener("squeezeend",O),s.addEventListener("end",N),s.addEventListener("inputsourceschange",G),y.xrCompatible!==!0&&await e.makeXRCompatible(),A=t.getPixelRatio(),t.getSize(w),x&&"createProjectionLayer"in XRWebGLBinding.prototype){let ht=null,Dt=null,St=null;y.depth&&(St=y.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,ht=y.stencil?Ps:vs,Dt=y.stencil?Is:Vn);let Yt={colorFormat:e.RGBA8,depthFormat:St,scaleFactor:r};h=this.getBinding(),d=h.createProjectionLayer(Yt),s.updateRenderState({layers:[d]}),t.setPixelRatio(1),t.setSize(d.textureWidth,d.textureHeight,!1),_=new Ke(d.textureWidth,d.textureHeight,{format:Sn,type:Dn,depthTexture:new Vi(d.textureWidth,d.textureHeight,Dt,void 0,void 0,void 0,void 0,void 0,void 0,ht),stencilBuffer:y.stencil,colorSpace:t.outputColorSpace,samples:y.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1})}else{let ht={antialias:y.antialias,alpha:!0,depth:y.depth,stencil:y.stencil,framebufferScaleFactor:r};f=new XRWebGLLayer(s,e,ht),s.updateRenderState({baseLayer:f}),t.setPixelRatio(1),t.setSize(f.framebufferWidth,f.framebufferHeight,!1),_=new Ke(f.framebufferWidth,f.framebufferHeight,{format:Sn,type:Dn,colorSpace:t.outputColorSpace,stencilBuffer:y.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1})}_.isXRRenderTarget=!0,this.setFoveation(l),c=null,o=await s.requestReferenceSpace(a),Zt.setContext(s),Zt.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return m.getDepthTexture()};function G($){for(let et=0;et<$.removed.length;et++){let ht=$.removed[et],Dt=v.indexOf(ht);Dt>=0&&(v[Dt]=null,S[Dt].disconnect(ht))}for(let et=0;et<$.added.length;et++){let ht=$.added[et],Dt=v.indexOf(ht);if(Dt===-1){for(let Yt=0;Yt<S.length;Yt++)if(Yt>=v.length){v.push(ht),Dt=Yt;break}else if(v[Yt]===null){v[Yt]=ht,Dt=Yt;break}if(Dt===-1)break}let St=S[Dt];St&&St.connect(ht)}}let V=new U,q=new U;function Z($,et,ht){V.setFromMatrixPosition(et.matrixWorld),q.setFromMatrixPosition(ht.matrixWorld);let Dt=V.distanceTo(q),St=et.projectionMatrix.elements,Yt=ht.projectionMatrix.elements,Fe=St[14]/(St[10]-1),F=St[14]/(St[10]+1),pe=(St[9]+1)/St[5],kt=(St[9]-1)/St[5],Pt=(St[8]-1)/St[0],yt=(Yt[8]+1)/Yt[0],he=Fe*Pt,Mt=Fe*yt,Ht=Dt/(-Pt+yt),Oe=Ht*-Pt;if(et.matrixWorld.decompose($.position,$.quaternion,$.scale),$.translateX(Oe),$.translateZ(Ht),$.matrixWorld.compose($.position,$.quaternion,$.scale),$.matrixWorldInverse.copy($.matrixWorld).invert(),St[10]===-1)$.projectionMatrix.copy(et.projectionMatrix),$.projectionMatrixInverse.copy(et.projectionMatrixInverse);else{let Ee=Fe+Ht,P=F+Ht,E=he-Oe,H=Mt+(Dt-Oe),J=pe*F/P*Ee,nt=kt*F/P*Ee;$.projectionMatrix.makePerspective(E,H,J,nt,Ee,P),$.projectionMatrixInverse.copy($.projectionMatrix).invert()}}function it($,et){et===null?$.matrixWorld.copy($.matrix):$.matrixWorld.multiplyMatrices(et.matrixWorld,$.matrix),$.matrixWorldInverse.copy($.matrixWorld).invert()}this.updateCamera=function($){if(s===null)return;let et=$.near,ht=$.far;m.texture!==null&&(m.depthNear>0&&(et=m.depthNear),m.depthFar>0&&(ht=m.depthFar)),I.near=T.near=b.near=et,I.far=T.far=b.far=ht,(L!==I.near||D!==I.far)&&(s.updateRenderState({depthNear:I.near,depthFar:I.far}),L=I.near,D=I.far),I.layers.mask=$.layers.mask|6,b.layers.mask=I.layers.mask&3,T.layers.mask=I.layers.mask&5;let Dt=$.parent,St=I.cameras;it(I,Dt);for(let Yt=0;Yt<St.length;Yt++)it(St[Yt],Dt);St.length===2?Z(I,b,T):I.projectionMatrix.copy(b.projectionMatrix),xt($,I,Dt)};function xt($,et,ht){ht===null?$.matrix.copy(et.matrixWorld):($.matrix.copy(ht.matrixWorld),$.matrix.invert(),$.matrix.multiply(et.matrixWorld)),$.matrix.decompose($.position,$.quaternion,$.scale),$.updateMatrixWorld(!0),$.projectionMatrix.copy(et.projectionMatrix),$.projectionMatrixInverse.copy(et.projectionMatrixInverse),$.isPerspectiveCamera&&($.fov=zi*2*Math.atan(1/$.projectionMatrix.elements[5]),$.zoom=1)}this.getCamera=function(){return I},this.getFoveation=function(){if(!(d===null&&f===null))return l},this.setFoveation=function($){l=$,d!==null&&(d.fixedFoveation=$),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=$)},this.hasDepthSensing=function(){return m.texture!==null},this.getDepthSensingMesh=function(){return m.getMesh(I)},this.getCameraTexture=function($){return p[$]};let Bt=null;function ee($,et){if(u=et.getViewerPose(c||o),g=et,u!==null){let ht=u.views;f!==null&&(t.setRenderTargetFramebuffer(_,f.framebuffer),t.setRenderTarget(_));let Dt=!1;ht.length!==I.cameras.length&&(I.cameras.length=0,Dt=!0);for(let F=0;F<ht.length;F++){let pe=ht[F],kt=null;if(f!==null)kt=f.getViewport(pe);else{let yt=h.getViewSubImage(d,pe);kt=yt.viewport,F===0&&(t.setRenderTargetTextures(_,yt.colorTexture,yt.depthStencilTexture),t.setRenderTarget(_))}let Pt=C[F];Pt===void 0&&(Pt=new ze,Pt.layers.enable(F),Pt.viewport=new Kt,C[F]=Pt),Pt.matrix.fromArray(pe.transform.matrix),Pt.matrix.decompose(Pt.position,Pt.quaternion,Pt.scale),Pt.projectionMatrix.fromArray(pe.projectionMatrix),Pt.projectionMatrixInverse.copy(Pt.projectionMatrix).invert(),Pt.viewport.set(kt.x,kt.y,kt.width,kt.height),F===0&&(I.matrix.copy(Pt.matrix),I.matrix.decompose(I.position,I.quaternion,I.scale)),Dt===!0&&I.cameras.push(Pt)}let St=s.enabledFeatures;if(St&&St.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&x){h=n.getBinding();let F=h.getDepthInformation(ht[0]);F&&F.isValid&&F.texture&&m.init(F,s.renderState)}if(St&&St.includes("camera-access")&&x){t.state.unbindTexture(),h=n.getBinding();for(let F=0;F<ht.length;F++){let pe=ht[F].camera;if(pe){let kt=p[pe];kt||(kt=new br,p[pe]=kt);let Pt=h.getCameraImage(pe);kt.sourceTexture=Pt}}}}for(let ht=0;ht<S.length;ht++){let Dt=v[ht],St=S[ht];Dt!==null&&St!==void 0&&St.update(Dt,et,c||o)}Bt&&Bt($,et),et.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:et}),g=null}let Zt=new df;Zt.setAnimationLoop(ee),this.setAnimationLoop=function($){Bt=$},this.dispose=function(){}}},Ji=new un,m_=new jt;function g_(i,t){function e(m,p){m.matrixAutoUpdate===!0&&m.updateMatrix(),p.value.copy(m.matrix)}function n(m,p){p.color.getRGB(m.fogColor.value,Rc(i)),p.isFog?(m.fogNear.value=p.near,m.fogFar.value=p.far):p.isFogExp2&&(m.fogDensity.value=p.density)}function s(m,p,y,M,_){p.isMeshBasicMaterial||p.isMeshLambertMaterial?r(m,p):p.isMeshToonMaterial?(r(m,p),h(m,p)):p.isMeshPhongMaterial?(r(m,p),u(m,p)):p.isMeshStandardMaterial?(r(m,p),d(m,p),p.isMeshPhysicalMaterial&&f(m,p,_)):p.isMeshMatcapMaterial?(r(m,p),g(m,p)):p.isMeshDepthMaterial?r(m,p):p.isMeshDistanceMaterial?(r(m,p),x(m,p)):p.isMeshNormalMaterial?r(m,p):p.isLineBasicMaterial?(o(m,p),p.isLineDashedMaterial&&a(m,p)):p.isPointsMaterial?l(m,p,y,M):p.isSpriteMaterial?c(m,p):p.isShadowMaterial?(m.color.value.copy(p.color),m.opacity.value=p.opacity):p.isShaderMaterial&&(p.uniformsNeedUpdate=!1)}function r(m,p){m.opacity.value=p.opacity,p.color&&m.diffuse.value.copy(p.color),p.emissive&&m.emissive.value.copy(p.emissive).multiplyScalar(p.emissiveIntensity),p.map&&(m.map.value=p.map,e(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,e(p.alphaMap,m.alphaMapTransform)),p.bumpMap&&(m.bumpMap.value=p.bumpMap,e(p.bumpMap,m.bumpMapTransform),m.bumpScale.value=p.bumpScale,p.side===De&&(m.bumpScale.value*=-1)),p.normalMap&&(m.normalMap.value=p.normalMap,e(p.normalMap,m.normalMapTransform),m.normalScale.value.copy(p.normalScale),p.side===De&&m.normalScale.value.negate()),p.displacementMap&&(m.displacementMap.value=p.displacementMap,e(p.displacementMap,m.displacementMapTransform),m.displacementScale.value=p.displacementScale,m.displacementBias.value=p.displacementBias),p.emissiveMap&&(m.emissiveMap.value=p.emissiveMap,e(p.emissiveMap,m.emissiveMapTransform)),p.specularMap&&(m.specularMap.value=p.specularMap,e(p.specularMap,m.specularMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest);let y=t.get(p),M=y.envMap,_=y.envMapRotation;M&&(m.envMap.value=M,Ji.copy(_),Ji.x*=-1,Ji.y*=-1,Ji.z*=-1,M.isCubeTexture&&M.isRenderTargetTexture===!1&&(Ji.y*=-1,Ji.z*=-1),m.envMapRotation.value.setFromMatrix4(m_.makeRotationFromEuler(Ji)),m.flipEnvMap.value=M.isCubeTexture&&M.isRenderTargetTexture===!1?-1:1,m.reflectivity.value=p.reflectivity,m.ior.value=p.ior,m.refractionRatio.value=p.refractionRatio),p.lightMap&&(m.lightMap.value=p.lightMap,m.lightMapIntensity.value=p.lightMapIntensity,e(p.lightMap,m.lightMapTransform)),p.aoMap&&(m.aoMap.value=p.aoMap,m.aoMapIntensity.value=p.aoMapIntensity,e(p.aoMap,m.aoMapTransform))}function o(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,p.map&&(m.map.value=p.map,e(p.map,m.mapTransform))}function a(m,p){m.dashSize.value=p.dashSize,m.totalSize.value=p.dashSize+p.gapSize,m.scale.value=p.scale}function l(m,p,y,M){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.size.value=p.size*y,m.scale.value=M*.5,p.map&&(m.map.value=p.map,e(p.map,m.uvTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,e(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function c(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.rotation.value=p.rotation,p.map&&(m.map.value=p.map,e(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,e(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function u(m,p){m.specular.value.copy(p.specular),m.shininess.value=Math.max(p.shininess,1e-4)}function h(m,p){p.gradientMap&&(m.gradientMap.value=p.gradientMap)}function d(m,p){m.metalness.value=p.metalness,p.metalnessMap&&(m.metalnessMap.value=p.metalnessMap,e(p.metalnessMap,m.metalnessMapTransform)),m.roughness.value=p.roughness,p.roughnessMap&&(m.roughnessMap.value=p.roughnessMap,e(p.roughnessMap,m.roughnessMapTransform)),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)}function f(m,p,y){m.ior.value=p.ior,p.sheen>0&&(m.sheenColor.value.copy(p.sheenColor).multiplyScalar(p.sheen),m.sheenRoughness.value=p.sheenRoughness,p.sheenColorMap&&(m.sheenColorMap.value=p.sheenColorMap,e(p.sheenColorMap,m.sheenColorMapTransform)),p.sheenRoughnessMap&&(m.sheenRoughnessMap.value=p.sheenRoughnessMap,e(p.sheenRoughnessMap,m.sheenRoughnessMapTransform))),p.clearcoat>0&&(m.clearcoat.value=p.clearcoat,m.clearcoatRoughness.value=p.clearcoatRoughness,p.clearcoatMap&&(m.clearcoatMap.value=p.clearcoatMap,e(p.clearcoatMap,m.clearcoatMapTransform)),p.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=p.clearcoatRoughnessMap,e(p.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),p.clearcoatNormalMap&&(m.clearcoatNormalMap.value=p.clearcoatNormalMap,e(p.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(p.clearcoatNormalScale),p.side===De&&m.clearcoatNormalScale.value.negate())),p.dispersion>0&&(m.dispersion.value=p.dispersion),p.iridescence>0&&(m.iridescence.value=p.iridescence,m.iridescenceIOR.value=p.iridescenceIOR,m.iridescenceThicknessMinimum.value=p.iridescenceThicknessRange[0],m.iridescenceThicknessMaximum.value=p.iridescenceThicknessRange[1],p.iridescenceMap&&(m.iridescenceMap.value=p.iridescenceMap,e(p.iridescenceMap,m.iridescenceMapTransform)),p.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=p.iridescenceThicknessMap,e(p.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),p.transmission>0&&(m.transmission.value=p.transmission,m.transmissionSamplerMap.value=y.texture,m.transmissionSamplerSize.value.set(y.width,y.height),p.transmissionMap&&(m.transmissionMap.value=p.transmissionMap,e(p.transmissionMap,m.transmissionMapTransform)),m.thickness.value=p.thickness,p.thicknessMap&&(m.thicknessMap.value=p.thicknessMap,e(p.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=p.attenuationDistance,m.attenuationColor.value.copy(p.attenuationColor)),p.anisotropy>0&&(m.anisotropyVector.value.set(p.anisotropy*Math.cos(p.anisotropyRotation),p.anisotropy*Math.sin(p.anisotropyRotation)),p.anisotropyMap&&(m.anisotropyMap.value=p.anisotropyMap,e(p.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=p.specularIntensity,m.specularColor.value.copy(p.specularColor),p.specularColorMap&&(m.specularColorMap.value=p.specularColorMap,e(p.specularColorMap,m.specularColorMapTransform)),p.specularIntensityMap&&(m.specularIntensityMap.value=p.specularIntensityMap,e(p.specularIntensityMap,m.specularIntensityMapTransform))}function g(m,p){p.matcap&&(m.matcap.value=p.matcap)}function x(m,p){let y=t.get(p).light;m.referencePosition.value.setFromMatrixPosition(y.matrixWorld),m.nearDistance.value=y.shadow.camera.near,m.farDistance.value=y.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function x_(i,t,e,n){let s={},r={},o=[],a=i.getParameter(i.MAX_UNIFORM_BUFFER_BINDINGS);function l(y,M){let _=M.program;n.uniformBlockBinding(y,_)}function c(y,M){let _=s[y.id];_===void 0&&(g(y),_=u(y),s[y.id]=_,y.addEventListener("dispose",m));let S=M.program;n.updateUBOMapping(y,S);let v=t.render.frame;r[y.id]!==v&&(d(y),r[y.id]=v)}function u(y){let M=h();y.__bindingPointIndex=M;let _=i.createBuffer(),S=y.__size,v=y.usage;return i.bindBuffer(i.UNIFORM_BUFFER,_),i.bufferData(i.UNIFORM_BUFFER,S,v),i.bindBuffer(i.UNIFORM_BUFFER,null),i.bindBufferBase(i.UNIFORM_BUFFER,M,_),_}function h(){for(let y=0;y<a;y++)if(o.indexOf(y)===-1)return o.push(y),y;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function d(y){let M=s[y.id],_=y.uniforms,S=y.__cache;i.bindBuffer(i.UNIFORM_BUFFER,M);for(let v=0,w=_.length;v<w;v++){let A=Array.isArray(_[v])?_[v]:[_[v]];for(let b=0,T=A.length;b<T;b++){let C=A[b];if(f(C,v,b,S)===!0){let I=C.__offset,L=Array.isArray(C.value)?C.value:[C.value],D=0;for(let O=0;O<L.length;O++){let N=L[O],G=x(N);typeof N=="number"||typeof N=="boolean"?(C.__data[0]=N,i.bufferSubData(i.UNIFORM_BUFFER,I+D,C.__data)):N.isMatrix3?(C.__data[0]=N.elements[0],C.__data[1]=N.elements[1],C.__data[2]=N.elements[2],C.__data[3]=0,C.__data[4]=N.elements[3],C.__data[5]=N.elements[4],C.__data[6]=N.elements[5],C.__data[7]=0,C.__data[8]=N.elements[6],C.__data[9]=N.elements[7],C.__data[10]=N.elements[8],C.__data[11]=0):(N.toArray(C.__data,D),D+=G.storage/Float32Array.BYTES_PER_ELEMENT)}i.bufferSubData(i.UNIFORM_BUFFER,I,C.__data)}}}i.bindBuffer(i.UNIFORM_BUFFER,null)}function f(y,M,_,S){let v=y.value,w=M+"_"+_;if(S[w]===void 0)return typeof v=="number"||typeof v=="boolean"?S[w]=v:S[w]=v.clone(),!0;{let A=S[w];if(typeof v=="number"||typeof v=="boolean"){if(A!==v)return S[w]=v,!0}else if(A.equals(v)===!1)return A.copy(v),!0}return!1}function g(y){let M=y.uniforms,_=0,S=16;for(let w=0,A=M.length;w<A;w++){let b=Array.isArray(M[w])?M[w]:[M[w]];for(let T=0,C=b.length;T<C;T++){let I=b[T],L=Array.isArray(I.value)?I.value:[I.value];for(let D=0,O=L.length;D<O;D++){let N=L[D],G=x(N),V=_%S,q=V%G.boundary,Z=V+q;_+=q,Z!==0&&S-Z<G.storage&&(_+=S-Z),I.__data=new Float32Array(G.storage/Float32Array.BYTES_PER_ELEMENT),I.__offset=_,_+=G.storage}}}let v=_%S;return v>0&&(_+=S-v),y.__size=_,y.__cache={},this}function x(y){let M={boundary:0,storage:0};return typeof y=="number"||typeof y=="boolean"?(M.boundary=4,M.storage=4):y.isVector2?(M.boundary=8,M.storage=8):y.isVector3||y.isColor?(M.boundary=16,M.storage=12):y.isVector4?(M.boundary=16,M.storage=16):y.isMatrix3?(M.boundary=48,M.storage=48):y.isMatrix4?(M.boundary=64,M.storage=64):y.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",y),M}function m(y){let M=y.target;M.removeEventListener("dispose",m);let _=o.indexOf(M.__bindingPointIndex);o.splice(_,1),i.deleteBuffer(s[M.id]),delete s[M.id],delete r[M.id]}function p(){for(let y in s)i.deleteBuffer(s[y]);o=[],s={},r={}}return{bind:l,update:c,dispose:p}}var nl=class{constructor(t={}){let{canvas:e=Bu(),context:n=null,depth:s=!0,stencil:r=!1,alpha:o=!1,antialias:a=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:u="default",failIfMajorPerformanceCaveat:h=!1,reversedDepthBuffer:d=!1}=t;this.isWebGLRenderer=!0;let f;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");f=n.getContextAttributes().alpha}else f=o;let g=new Uint32Array(4),x=new Int32Array(4),m=null,p=null,y=[],M=[];this.domElement=e,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=li,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let _=this,S=!1;this._outputColorSpace=Pe;let v=0,w=0,A=null,b=-1,T=null,C=new Kt,I=new Kt,L=null,D=new Ft(0),O=0,N=e.width,G=e.height,V=1,q=null,Z=null,it=new Kt(0,0,N,G),xt=new Kt(0,0,N,G),Bt=!1,ee=new Ts,Zt=!1,$=!1,et=new jt,ht=new U,Dt=new Kt,St={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},Yt=!1;function Fe(){return A===null?V:1}let F=n;function pe(R,z){return e.getContext(R,z)}try{let R={alpha:!0,depth:s,stencil:r,antialias:a,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:u,failIfMajorPerformanceCaveat:h};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${"180"}`),e.addEventListener("webglcontextlost",ct,!1),e.addEventListener("webglcontextrestored",vt,!1),e.addEventListener("webglcontextcreationerror",st,!1),F===null){let z="webgl2";if(F=pe(z,R),F===null)throw pe(z)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(R){throw console.error("THREE.WebGLRenderer: "+R.message),R}let kt,Pt,yt,he,Mt,Ht,Oe,Ee,P,E,H,J,nt,Y,Rt,lt,At,Et,ot,pt,Nt,Ct,ft,Wt;function B(){kt=new Ng(F),kt.init(),Ct=new f_(F,kt),Pt=new Cg(F,kt,t,Ct),yt=new h_(F,kt),Pt.reversedDepthBuffer&&d&&yt.buffers.depth.setReversed(!0),he=new Bg(F),Mt=new Kx,Ht=new u_(F,kt,yt,Mt,Pt,Ct,he),Oe=new Ig(_),Ee=new Ug(_),P=new Wp(F),ft=new Ag(F,P),E=new Fg(F,P,he,ft),H=new kg(F,E,P,he),ot=new zg(F,Pt,Ht),lt=new Rg(Mt),J=new Jx(_,Oe,Ee,kt,Pt,ft,lt),nt=new g_(_,Mt),Y=new Qx,Rt=new r_(kt),Et=new Tg(_,Oe,Ee,yt,H,f,l),At=new l_(_,H,Pt),Wt=new x_(F,he,Pt,yt),pt=new Eg(F,kt,he),Nt=new Og(F,kt,he),he.programs=J.programs,_.capabilities=Pt,_.extensions=kt,_.properties=Mt,_.renderLists=Y,_.shadowMap=At,_.state=yt,_.info=he}B();let at=new Yc(_,F);this.xr=at,this.getContext=function(){return F},this.getContextAttributes=function(){return F.getContextAttributes()},this.forceContextLoss=function(){let R=kt.get("WEBGL_lose_context");R&&R.loseContext()},this.forceContextRestore=function(){let R=kt.get("WEBGL_lose_context");R&&R.restoreContext()},this.getPixelRatio=function(){return V},this.setPixelRatio=function(R){R!==void 0&&(V=R,this.setSize(N,G,!1))},this.getSize=function(R){return R.set(N,G)},this.setSize=function(R,z,W=!0){if(at.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}N=R,G=z,e.width=Math.floor(R*V),e.height=Math.floor(z*V),W===!0&&(e.style.width=R+"px",e.style.height=z+"px"),this.setViewport(0,0,R,z)},this.getDrawingBufferSize=function(R){return R.set(N*V,G*V).floor()},this.setDrawingBufferSize=function(R,z,W){N=R,G=z,V=W,e.width=Math.floor(R*W),e.height=Math.floor(z*W),this.setViewport(0,0,R,z)},this.getCurrentViewport=function(R){return R.copy(C)},this.getViewport=function(R){return R.copy(it)},this.setViewport=function(R,z,W,X){R.isVector4?it.set(R.x,R.y,R.z,R.w):it.set(R,z,W,X),yt.viewport(C.copy(it).multiplyScalar(V).round())},this.getScissor=function(R){return R.copy(xt)},this.setScissor=function(R,z,W,X){R.isVector4?xt.set(R.x,R.y,R.z,R.w):xt.set(R,z,W,X),yt.scissor(I.copy(xt).multiplyScalar(V).round())},this.getScissorTest=function(){return Bt},this.setScissorTest=function(R){yt.setScissorTest(Bt=R)},this.setOpaqueSort=function(R){q=R},this.setTransparentSort=function(R){Z=R},this.getClearColor=function(R){return R.copy(Et.getClearColor())},this.setClearColor=function(){Et.setClearColor(...arguments)},this.getClearAlpha=function(){return Et.getClearAlpha()},this.setClearAlpha=function(){Et.setClearAlpha(...arguments)},this.clear=function(R=!0,z=!0,W=!0){let X=0;if(R){let k=!1;if(A!==null){let rt=A.texture.format;k=rt===Sa||rt===ba||rt===Ma}if(k){let rt=A.texture.type,dt=rt===Dn||rt===Vn||rt===Rs||rt===Is||rt===_a||rt===va,bt=Et.getClearColor(),_t=Et.getClearAlpha(),Ut=bt.r,Ot=bt.g,It=bt.b;dt?(g[0]=Ut,g[1]=Ot,g[2]=It,g[3]=_t,F.clearBufferuiv(F.COLOR,0,g)):(x[0]=Ut,x[1]=Ot,x[2]=It,x[3]=_t,F.clearBufferiv(F.COLOR,0,x))}else X|=F.COLOR_BUFFER_BIT}z&&(X|=F.DEPTH_BUFFER_BIT),W&&(X|=F.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),F.clear(X)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){e.removeEventListener("webglcontextlost",ct,!1),e.removeEventListener("webglcontextrestored",vt,!1),e.removeEventListener("webglcontextcreationerror",st,!1),Et.dispose(),Y.dispose(),Rt.dispose(),Mt.dispose(),Oe.dispose(),Ee.dispose(),H.dispose(),ft.dispose(),Wt.dispose(),J.dispose(),at.dispose(),at.removeEventListener("sessionstart",Nn),at.removeEventListener("sessionend",Mh),Ri.stop()};function ct(R){R.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),S=!0}function vt(){console.log("THREE.WebGLRenderer: Context Restored."),S=!1;let R=he.autoReset,z=At.enabled,W=At.autoUpdate,X=At.needsUpdate,k=At.type;B(),he.autoReset=R,At.enabled=z,At.autoUpdate=W,At.needsUpdate=X,At.type=k}function st(R){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",R.statusMessage)}function j(R){let z=R.target;z.removeEventListener("dispose",j),wt(z)}function wt(R){Vt(R),Mt.remove(R)}function Vt(R){let z=Mt.get(R).programs;z!==void 0&&(z.forEach(function(W){J.releaseProgram(W)}),R.isShaderMaterial&&J.releaseShaderCache(R))}this.renderBufferDirect=function(R,z,W,X,k,rt){z===null&&(z=St);let dt=k.isMesh&&k.matrixWorld.determinant()<0,bt=Ed(R,z,W,X,k);yt.setMaterial(X,dt);let _t=W.index,Ut=1;if(X.wireframe===!0){if(_t=E.getWireframeAttribute(W),_t===void 0)return;Ut=2}let Ot=W.drawRange,It=W.attributes.position,$t=Ot.start*Ut,le=(Ot.start+Ot.count)*Ut;rt!==null&&($t=Math.max($t,rt.start*Ut),le=Math.min(le,(rt.start+rt.count)*Ut)),_t!==null?($t=Math.max($t,0),le=Math.min(le,_t.count)):It!=null&&($t=Math.max($t,0),le=Math.min(le,It.count));let Se=le-$t;if(Se<0||Se===1/0)return;ft.setup(k,X,bt,W,_t);let xe,ue=pt;if(_t!==null&&(xe=P.get(_t),ue=Nt,ue.setIndex(xe)),k.isMesh)X.wireframe===!0?(yt.setLineWidth(X.wireframeLinewidth*Fe()),ue.setMode(F.LINES)):ue.setMode(F.TRIANGLES);else if(k.isLine){let Lt=X.linewidth;Lt===void 0&&(Lt=1),yt.setLineWidth(Lt*Fe()),k.isLineSegments?ue.setMode(F.LINES):k.isLineLoop?ue.setMode(F.LINE_LOOP):ue.setMode(F.LINE_STRIP)}else k.isPoints?ue.setMode(F.POINTS):k.isSprite&&ue.setMode(F.TRIANGLES);if(k.isBatchedMesh)if(k._multiDrawInstances!==null)Ms("THREE.WebGLRenderer: renderMultiDrawInstances has been deprecated and will be removed in r184. Append to renderMultiDraw arguments and use indirection."),ue.renderMultiDrawInstances(k._multiDrawStarts,k._multiDrawCounts,k._multiDrawCount,k._multiDrawInstances);else if(kt.get("WEBGL_multi_draw"))ue.renderMultiDraw(k._multiDrawStarts,k._multiDrawCounts,k._multiDrawCount);else{let Lt=k._multiDrawStarts,Me=k._multiDrawCounts,ne=k._multiDrawCount,an=_t?P.get(_t).bytesPerElement:1,es=Mt.get(X).currentProgram.getUniforms();for(let ln=0;ln<ne;ln++)es.setValue(F,"_gl_DrawID",ln),ue.render(Lt[ln]/an,Me[ln])}else if(k.isInstancedMesh)ue.renderInstances($t,Se,k.count);else if(W.isInstancedBufferGeometry){let Lt=W._maxInstanceCount!==void 0?W._maxInstanceCount:1/0,Me=Math.min(W.instanceCount,Lt);ue.renderInstances($t,Se,Me)}else ue.render($t,Se)};function me(R,z,W){R.transparent===!0&&R.side===ce&&R.forceSinglePass===!1?(R.side=De,R.needsUpdate=!0,so(R,z,W),R.side=ii,R.needsUpdate=!0,so(R,z,W),R.side=ce):so(R,z,W)}this.compile=function(R,z,W=null){W===null&&(W=R),p=Rt.get(W),p.init(z),M.push(p),W.traverseVisible(function(k){k.isLight&&k.layers.test(z.layers)&&(p.pushLight(k),k.castShadow&&p.pushShadow(k))}),R!==W&&R.traverseVisible(function(k){k.isLight&&k.layers.test(z.layers)&&(p.pushLight(k),k.castShadow&&p.pushShadow(k))}),p.setupLights();let X=new Set;return R.traverse(function(k){if(!(k.isMesh||k.isPoints||k.isLine||k.isSprite))return;let rt=k.material;if(rt)if(Array.isArray(rt))for(let dt=0;dt<rt.length;dt++){let bt=rt[dt];me(bt,W,k),X.add(bt)}else me(rt,W,k),X.add(rt)}),p=M.pop(),X},this.compileAsync=function(R,z,W=null){let X=this.compile(R,z,W);return new Promise(k=>{function rt(){if(X.forEach(function(dt){Mt.get(dt).currentProgram.isReady()&&X.delete(dt)}),X.size===0){k(R);return}setTimeout(rt,10)}kt.get("KHR_parallel_shader_compile")!==null?rt():setTimeout(rt,10)})};let re=null;function Zn(R){re&&re(R)}function Nn(){Ri.stop()}function Mh(){Ri.start()}let Ri=new df;Ri.setAnimationLoop(Zn),typeof self<"u"&&Ri.setContext(self),this.setAnimationLoop=function(R){re=R,at.setAnimationLoop(R),R===null?Ri.stop():Ri.start()},at.addEventListener("sessionstart",Nn),at.addEventListener("sessionend",Mh),this.render=function(R,z){if(z!==void 0&&z.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(S===!0)return;if(R.matrixWorldAutoUpdate===!0&&R.updateMatrixWorld(),z.parent===null&&z.matrixWorldAutoUpdate===!0&&z.updateMatrixWorld(),at.enabled===!0&&at.isPresenting===!0&&(at.cameraAutoUpdate===!0&&at.updateCamera(z),z=at.getCamera()),R.isScene===!0&&R.onBeforeRender(_,R,z,A),p=Rt.get(R,M.length),p.init(z),M.push(p),et.multiplyMatrices(z.projectionMatrix,z.matrixWorldInverse),ee.setFromProjectionMatrix(et,Rn,z.reversedDepth),$=this.localClippingEnabled,Zt=lt.init(this.clippingPlanes,$),m=Y.get(R,y.length),m.init(),y.push(m),at.enabled===!0&&at.isPresenting===!0){let rt=_.xr.getDepthSensingMesh();rt!==null&&Tl(rt,z,-1/0,_.sortObjects)}Tl(R,z,0,_.sortObjects),m.finish(),_.sortObjects===!0&&m.sort(q,Z),Yt=at.enabled===!1||at.isPresenting===!1||at.hasDepthSensing()===!1,Yt&&Et.addToRenderList(m,R),this.info.render.frame++,Zt===!0&&lt.beginShadows();let W=p.state.shadowsArray;At.render(W,R,z),Zt===!0&&lt.endShadows(),this.info.autoReset===!0&&this.info.reset();let X=m.opaque,k=m.transmissive;if(p.setupLights(),z.isArrayCamera){let rt=z.cameras;if(k.length>0)for(let dt=0,bt=rt.length;dt<bt;dt++){let _t=rt[dt];Sh(X,k,R,_t)}Yt&&Et.render(R);for(let dt=0,bt=rt.length;dt<bt;dt++){let _t=rt[dt];bh(m,R,_t,_t.viewport)}}else k.length>0&&Sh(X,k,R,z),Yt&&Et.render(R),bh(m,R,z);A!==null&&w===0&&(Ht.updateMultisampleRenderTarget(A),Ht.updateRenderTargetMipmap(A)),R.isScene===!0&&R.onAfterRender(_,R,z),ft.resetDefaultState(),b=-1,T=null,M.pop(),M.length>0?(p=M[M.length-1],Zt===!0&&lt.setGlobalState(_.clippingPlanes,p.state.camera)):p=null,y.pop(),y.length>0?m=y[y.length-1]:m=null};function Tl(R,z,W,X){if(R.visible===!1)return;if(R.layers.test(z.layers)){if(R.isGroup)W=R.renderOrder;else if(R.isLOD)R.autoUpdate===!0&&R.update(z);else if(R.isLight)p.pushLight(R),R.castShadow&&p.pushShadow(R);else if(R.isSprite){if(!R.frustumCulled||ee.intersectsSprite(R)){X&&Dt.setFromMatrixPosition(R.matrixWorld).applyMatrix4(et);let dt=H.update(R),bt=R.material;bt.visible&&m.push(R,dt,bt,W,Dt.z,null)}}else if((R.isMesh||R.isLine||R.isPoints)&&(!R.frustumCulled||ee.intersectsObject(R))){let dt=H.update(R),bt=R.material;if(X&&(R.boundingSphere!==void 0?(R.boundingSphere===null&&R.computeBoundingSphere(),Dt.copy(R.boundingSphere.center)):(dt.boundingSphere===null&&dt.computeBoundingSphere(),Dt.copy(dt.boundingSphere.center)),Dt.applyMatrix4(R.matrixWorld).applyMatrix4(et)),Array.isArray(bt)){let _t=dt.groups;for(let Ut=0,Ot=_t.length;Ut<Ot;Ut++){let It=_t[Ut],$t=bt[It.materialIndex];$t&&$t.visible&&m.push(R,dt,$t,W,Dt.z,It)}}else bt.visible&&m.push(R,dt,bt,W,Dt.z,null)}}let rt=R.children;for(let dt=0,bt=rt.length;dt<bt;dt++)Tl(rt[dt],z,W,X)}function bh(R,z,W,X){let k=R.opaque,rt=R.transmissive,dt=R.transparent;p.setupLightsView(W),Zt===!0&&lt.setGlobalState(_.clippingPlanes,W),X&&yt.viewport(C.copy(X)),k.length>0&&io(k,z,W),rt.length>0&&io(rt,z,W),dt.length>0&&io(dt,z,W),yt.buffers.depth.setTest(!0),yt.buffers.depth.setMask(!0),yt.buffers.color.setMask(!0),yt.setPolygonOffset(!1)}function Sh(R,z,W,X){if((W.isScene===!0?W.overrideMaterial:null)!==null)return;p.state.transmissionRenderTarget[X.id]===void 0&&(p.state.transmissionRenderTarget[X.id]=new Ke(1,1,{generateMipmaps:!0,type:kt.has("EXT_color_buffer_half_float")||kt.has("EXT_color_buffer_float")?qe:Dn,minFilter:ci,samples:4,stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:te.workingColorSpace}));let rt=p.state.transmissionRenderTarget[X.id],dt=X.viewport||C;rt.setSize(dt.z*_.transmissionResolutionScale,dt.w*_.transmissionResolutionScale);let bt=_.getRenderTarget(),_t=_.getActiveCubeFace(),Ut=_.getActiveMipmapLevel();_.setRenderTarget(rt),_.getClearColor(D),O=_.getClearAlpha(),O<1&&_.setClearColor(16777215,.5),_.clear(),Yt&&Et.render(W);let Ot=_.toneMapping;_.toneMapping=li;let It=X.viewport;if(X.viewport!==void 0&&(X.viewport=void 0),p.setupLightsView(X),Zt===!0&&lt.setGlobalState(_.clippingPlanes,X),io(R,W,X),Ht.updateMultisampleRenderTarget(rt),Ht.updateRenderTargetMipmap(rt),kt.has("WEBGL_multisampled_render_to_texture")===!1){let $t=!1;for(let le=0,Se=z.length;le<Se;le++){let xe=z[le],ue=xe.object,Lt=xe.geometry,Me=xe.material,ne=xe.group;if(Me.side===ce&&ue.layers.test(X.layers)){let an=Me.side;Me.side=De,Me.needsUpdate=!0,wh(ue,W,X,Lt,Me,ne),Me.side=an,Me.needsUpdate=!0,$t=!0}}$t===!0&&(Ht.updateMultisampleRenderTarget(rt),Ht.updateRenderTargetMipmap(rt))}_.setRenderTarget(bt,_t,Ut),_.setClearColor(D,O),It!==void 0&&(X.viewport=It),_.toneMapping=Ot}function io(R,z,W){let X=z.isScene===!0?z.overrideMaterial:null;for(let k=0,rt=R.length;k<rt;k++){let dt=R[k],bt=dt.object,_t=dt.geometry,Ut=dt.group,Ot=dt.material;Ot.allowOverride===!0&&X!==null&&(Ot=X),bt.layers.test(W.layers)&&wh(bt,z,W,_t,Ot,Ut)}}function wh(R,z,W,X,k,rt){R.onBeforeRender(_,z,W,X,k,rt),R.modelViewMatrix.multiplyMatrices(W.matrixWorldInverse,R.matrixWorld),R.normalMatrix.getNormalMatrix(R.modelViewMatrix),k.onBeforeRender(_,z,W,X,R,rt),k.transparent===!0&&k.side===ce&&k.forceSinglePass===!1?(k.side=De,k.needsUpdate=!0,_.renderBufferDirect(W,z,X,k,R,rt),k.side=ii,k.needsUpdate=!0,_.renderBufferDirect(W,z,X,k,R,rt),k.side=ce):_.renderBufferDirect(W,z,X,k,R,rt),R.onAfterRender(_,z,W,X,k,rt)}function so(R,z,W){z.isScene!==!0&&(z=St);let X=Mt.get(R),k=p.state.lights,rt=p.state.shadowsArray,dt=k.state.version,bt=J.getParameters(R,k.state,rt,z,W),_t=J.getProgramCacheKey(bt),Ut=X.programs;X.environment=R.isMeshStandardMaterial?z.environment:null,X.fog=z.fog,X.envMap=(R.isMeshStandardMaterial?Ee:Oe).get(R.envMap||X.environment),X.envMapRotation=X.environment!==null&&R.envMap===null?z.environmentRotation:R.envMapRotation,Ut===void 0&&(R.addEventListener("dispose",j),Ut=new Map,X.programs=Ut);let Ot=Ut.get(_t);if(Ot!==void 0){if(X.currentProgram===Ot&&X.lightsStateVersion===dt)return Ah(R,bt),Ot}else bt.uniforms=J.getUniforms(R),R.onBeforeCompile(bt,_),Ot=J.acquireProgram(bt,_t),Ut.set(_t,Ot),X.uniforms=bt.uniforms;let It=X.uniforms;return(!R.isShaderMaterial&&!R.isRawShaderMaterial||R.clipping===!0)&&(It.clippingPlanes=lt.uniform),Ah(R,bt),X.needsLights=Rd(R),X.lightsStateVersion=dt,X.needsLights&&(It.ambientLightColor.value=k.state.ambient,It.lightProbe.value=k.state.probe,It.directionalLights.value=k.state.directional,It.directionalLightShadows.value=k.state.directionalShadow,It.spotLights.value=k.state.spot,It.spotLightShadows.value=k.state.spotShadow,It.rectAreaLights.value=k.state.rectArea,It.ltc_1.value=k.state.rectAreaLTC1,It.ltc_2.value=k.state.rectAreaLTC2,It.pointLights.value=k.state.point,It.pointLightShadows.value=k.state.pointShadow,It.hemisphereLights.value=k.state.hemi,It.directionalShadowMap.value=k.state.directionalShadowMap,It.directionalShadowMatrix.value=k.state.directionalShadowMatrix,It.spotShadowMap.value=k.state.spotShadowMap,It.spotLightMatrix.value=k.state.spotLightMatrix,It.spotLightMap.value=k.state.spotLightMap,It.pointShadowMap.value=k.state.pointShadowMap,It.pointShadowMatrix.value=k.state.pointShadowMatrix),X.currentProgram=Ot,X.uniformsList=null,Ot}function Th(R){if(R.uniformsList===null){let z=R.currentProgram.getUniforms();R.uniformsList=Ns.seqWithValue(z.seq,R.uniforms)}return R.uniformsList}function Ah(R,z){let W=Mt.get(R);W.outputColorSpace=z.outputColorSpace,W.batching=z.batching,W.batchingColor=z.batchingColor,W.instancing=z.instancing,W.instancingColor=z.instancingColor,W.instancingMorph=z.instancingMorph,W.skinning=z.skinning,W.morphTargets=z.morphTargets,W.morphNormals=z.morphNormals,W.morphColors=z.morphColors,W.morphTargetsCount=z.morphTargetsCount,W.numClippingPlanes=z.numClippingPlanes,W.numIntersection=z.numClipIntersection,W.vertexAlphas=z.vertexAlphas,W.vertexTangents=z.vertexTangents,W.toneMapping=z.toneMapping}function Ed(R,z,W,X,k){z.isScene!==!0&&(z=St),Ht.resetTextureUnits();let rt=z.fog,dt=X.isMeshStandardMaterial?z.environment:null,bt=A===null?_.outputColorSpace:A.isXRRenderTarget===!0?A.texture.colorSpace:si,_t=(X.isMeshStandardMaterial?Ee:Oe).get(X.envMap||dt),Ut=X.vertexColors===!0&&!!W.attributes.color&&W.attributes.color.itemSize===4,Ot=!!W.attributes.tangent&&(!!X.normalMap||X.anisotropy>0),It=!!W.morphAttributes.position,$t=!!W.morphAttributes.normal,le=!!W.morphAttributes.color,Se=li;X.toneMapped&&(A===null||A.isXRRenderTarget===!0)&&(Se=_.toneMapping);let xe=W.morphAttributes.position||W.morphAttributes.normal||W.morphAttributes.color,ue=xe!==void 0?xe.length:0,Lt=Mt.get(X),Me=p.state.lights;if(Zt===!0&&($===!0||R!==T)){let $e=R===T&&X.id===b;lt.setState(X,R,$e)}let ne=!1;X.version===Lt.__version?(Lt.needsLights&&Lt.lightsStateVersion!==Me.state.version||Lt.outputColorSpace!==bt||k.isBatchedMesh&&Lt.batching===!1||!k.isBatchedMesh&&Lt.batching===!0||k.isBatchedMesh&&Lt.batchingColor===!0&&k.colorTexture===null||k.isBatchedMesh&&Lt.batchingColor===!1&&k.colorTexture!==null||k.isInstancedMesh&&Lt.instancing===!1||!k.isInstancedMesh&&Lt.instancing===!0||k.isSkinnedMesh&&Lt.skinning===!1||!k.isSkinnedMesh&&Lt.skinning===!0||k.isInstancedMesh&&Lt.instancingColor===!0&&k.instanceColor===null||k.isInstancedMesh&&Lt.instancingColor===!1&&k.instanceColor!==null||k.isInstancedMesh&&Lt.instancingMorph===!0&&k.morphTexture===null||k.isInstancedMesh&&Lt.instancingMorph===!1&&k.morphTexture!==null||Lt.envMap!==_t||X.fog===!0&&Lt.fog!==rt||Lt.numClippingPlanes!==void 0&&(Lt.numClippingPlanes!==lt.numPlanes||Lt.numIntersection!==lt.numIntersection)||Lt.vertexAlphas!==Ut||Lt.vertexTangents!==Ot||Lt.morphTargets!==It||Lt.morphNormals!==$t||Lt.morphColors!==le||Lt.toneMapping!==Se||Lt.morphTargetsCount!==ue)&&(ne=!0):(ne=!0,Lt.__version=X.version);let an=Lt.currentProgram;ne===!0&&(an=so(X,z,k));let es=!1,ln=!1,Zs=!1,be=an.getUniforms(),gn=Lt.uniforms;if(yt.useProgram(an.program)&&(es=!0,ln=!0,Zs=!0),X.id!==b&&(b=X.id,ln=!0),es||T!==R){yt.buffers.depth.getReversed()&&R.reversedDepth!==!0&&(R._reversedDepth=!0,R.updateProjectionMatrix()),be.setValue(F,"projectionMatrix",R.projectionMatrix),be.setValue(F,"viewMatrix",R.matrixWorldInverse);let nn=be.map.cameraPosition;nn!==void 0&&nn.setValue(F,ht.setFromMatrixPosition(R.matrixWorld)),Pt.logarithmicDepthBuffer&&be.setValue(F,"logDepthBufFC",2/(Math.log(R.far+1)/Math.LN2)),(X.isMeshPhongMaterial||X.isMeshToonMaterial||X.isMeshLambertMaterial||X.isMeshBasicMaterial||X.isMeshStandardMaterial||X.isShaderMaterial)&&be.setValue(F,"isOrthographic",R.isOrthographicCamera===!0),T!==R&&(T=R,ln=!0,Zs=!0)}if(k.isSkinnedMesh){be.setOptional(F,k,"bindMatrix"),be.setOptional(F,k,"bindMatrixInverse");let $e=k.skeleton;$e&&($e.boneTexture===null&&$e.computeBoneTexture(),be.setValue(F,"boneTexture",$e.boneTexture,Ht))}k.isBatchedMesh&&(be.setOptional(F,k,"batchingTexture"),be.setValue(F,"batchingTexture",k._matricesTexture,Ht),be.setOptional(F,k,"batchingIdTexture"),be.setValue(F,"batchingIdTexture",k._indirectTexture,Ht),be.setOptional(F,k,"batchingColorTexture"),k._colorsTexture!==null&&be.setValue(F,"batchingColorTexture",k._colorsTexture,Ht));let xn=W.morphAttributes;if((xn.position!==void 0||xn.normal!==void 0||xn.color!==void 0)&&ot.update(k,W,an),(ln||Lt.receiveShadow!==k.receiveShadow)&&(Lt.receiveShadow=k.receiveShadow,be.setValue(F,"receiveShadow",k.receiveShadow)),X.isMeshGouraudMaterial&&X.envMap!==null&&(gn.envMap.value=_t,gn.flipEnvMap.value=_t.isCubeTexture&&_t.isRenderTargetTexture===!1?-1:1),X.isMeshStandardMaterial&&X.envMap===null&&z.environment!==null&&(gn.envMapIntensity.value=z.environmentIntensity),ln&&(be.setValue(F,"toneMappingExposure",_.toneMappingExposure),Lt.needsLights&&Cd(gn,Zs),rt&&X.fog===!0&&nt.refreshFogUniforms(gn,rt),nt.refreshMaterialUniforms(gn,X,V,G,p.state.transmissionRenderTarget[R.id]),Ns.upload(F,Th(Lt),gn,Ht)),X.isShaderMaterial&&X.uniformsNeedUpdate===!0&&(Ns.upload(F,Th(Lt),gn,Ht),X.uniformsNeedUpdate=!1),X.isSpriteMaterial&&be.setValue(F,"center",k.center),be.setValue(F,"modelViewMatrix",k.modelViewMatrix),be.setValue(F,"normalMatrix",k.normalMatrix),be.setValue(F,"modelMatrix",k.matrixWorld),X.isShaderMaterial||X.isRawShaderMaterial){let $e=X.uniformsGroups;for(let nn=0,Al=$e.length;nn<Al;nn++){let Ii=$e[nn];Wt.update(Ii,an),Wt.bind(Ii,an)}}return an}function Cd(R,z){R.ambientLightColor.needsUpdate=z,R.lightProbe.needsUpdate=z,R.directionalLights.needsUpdate=z,R.directionalLightShadows.needsUpdate=z,R.pointLights.needsUpdate=z,R.pointLightShadows.needsUpdate=z,R.spotLights.needsUpdate=z,R.spotLightShadows.needsUpdate=z,R.rectAreaLights.needsUpdate=z,R.hemisphereLights.needsUpdate=z}function Rd(R){return R.isMeshLambertMaterial||R.isMeshToonMaterial||R.isMeshPhongMaterial||R.isMeshStandardMaterial||R.isShadowMaterial||R.isShaderMaterial&&R.lights===!0}this.getActiveCubeFace=function(){return v},this.getActiveMipmapLevel=function(){return w},this.getRenderTarget=function(){return A},this.setRenderTargetTextures=function(R,z,W){let X=Mt.get(R);X.__autoAllocateDepthBuffer=R.resolveDepthBuffer===!1,X.__autoAllocateDepthBuffer===!1&&(X.__useRenderToTexture=!1),Mt.get(R.texture).__webglTexture=z,Mt.get(R.depthTexture).__webglTexture=X.__autoAllocateDepthBuffer?void 0:W,X.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(R,z){let W=Mt.get(R);W.__webglFramebuffer=z,W.__useDefaultFramebuffer=z===void 0};let Id=F.createFramebuffer();this.setRenderTarget=function(R,z=0,W=0){A=R,v=z,w=W;let X=!0,k=null,rt=!1,dt=!1;if(R){let _t=Mt.get(R);if(_t.__useDefaultFramebuffer!==void 0)yt.bindFramebuffer(F.FRAMEBUFFER,null),X=!1;else if(_t.__webglFramebuffer===void 0)Ht.setupRenderTarget(R);else if(_t.__hasExternalTextures)Ht.rebindTextures(R,Mt.get(R.texture).__webglTexture,Mt.get(R.depthTexture).__webglTexture);else if(R.depthBuffer){let It=R.depthTexture;if(_t.__boundDepthTexture!==It){if(It!==null&&Mt.has(It)&&(R.width!==It.image.width||R.height!==It.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");Ht.setupDepthRenderbuffer(R)}}let Ut=R.texture;(Ut.isData3DTexture||Ut.isDataArrayTexture||Ut.isCompressedArrayTexture)&&(dt=!0);let Ot=Mt.get(R).__webglFramebuffer;R.isWebGLCubeRenderTarget?(Array.isArray(Ot[z])?k=Ot[z][W]:k=Ot[z],rt=!0):R.samples>0&&Ht.useMultisampledRTT(R)===!1?k=Mt.get(R).__webglMultisampledFramebuffer:Array.isArray(Ot)?k=Ot[W]:k=Ot,C.copy(R.viewport),I.copy(R.scissor),L=R.scissorTest}else C.copy(it).multiplyScalar(V).floor(),I.copy(xt).multiplyScalar(V).floor(),L=Bt;if(W!==0&&(k=Id),yt.bindFramebuffer(F.FRAMEBUFFER,k)&&X&&yt.drawBuffers(R,k),yt.viewport(C),yt.scissor(I),yt.setScissorTest(L),rt){let _t=Mt.get(R.texture);F.framebufferTexture2D(F.FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_CUBE_MAP_POSITIVE_X+z,_t.__webglTexture,W)}else if(dt){let _t=z;for(let Ut=0;Ut<R.textures.length;Ut++){let Ot=Mt.get(R.textures[Ut]);F.framebufferTextureLayer(F.FRAMEBUFFER,F.COLOR_ATTACHMENT0+Ut,Ot.__webglTexture,W,_t)}}else if(R!==null&&W!==0){let _t=Mt.get(R.texture);F.framebufferTexture2D(F.FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_2D,_t.__webglTexture,W)}b=-1},this.readRenderTargetPixels=function(R,z,W,X,k,rt,dt,bt=0){if(!(R&&R.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let _t=Mt.get(R).__webglFramebuffer;if(R.isWebGLCubeRenderTarget&&dt!==void 0&&(_t=_t[dt]),_t){yt.bindFramebuffer(F.FRAMEBUFFER,_t);try{let Ut=R.textures[bt],Ot=Ut.format,It=Ut.type;if(!Pt.textureFormatReadable(Ot)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!Pt.textureTypeReadable(It)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}z>=0&&z<=R.width-X&&W>=0&&W<=R.height-k&&(R.textures.length>1&&F.readBuffer(F.COLOR_ATTACHMENT0+bt),F.readPixels(z,W,X,k,Ct.convert(Ot),Ct.convert(It),rt))}finally{let Ut=A!==null?Mt.get(A).__webglFramebuffer:null;yt.bindFramebuffer(F.FRAMEBUFFER,Ut)}}},this.readRenderTargetPixelsAsync=async function(R,z,W,X,k,rt,dt,bt=0){if(!(R&&R.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let _t=Mt.get(R).__webglFramebuffer;if(R.isWebGLCubeRenderTarget&&dt!==void 0&&(_t=_t[dt]),_t)if(z>=0&&z<=R.width-X&&W>=0&&W<=R.height-k){yt.bindFramebuffer(F.FRAMEBUFFER,_t);let Ut=R.textures[bt],Ot=Ut.format,It=Ut.type;if(!Pt.textureFormatReadable(Ot))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!Pt.textureTypeReadable(It))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let $t=F.createBuffer();F.bindBuffer(F.PIXEL_PACK_BUFFER,$t),F.bufferData(F.PIXEL_PACK_BUFFER,rt.byteLength,F.STREAM_READ),R.textures.length>1&&F.readBuffer(F.COLOR_ATTACHMENT0+bt),F.readPixels(z,W,X,k,Ct.convert(Ot),Ct.convert(It),0);let le=A!==null?Mt.get(A).__webglFramebuffer:null;yt.bindFramebuffer(F.FRAMEBUFFER,le);let Se=F.fenceSync(F.SYNC_GPU_COMMANDS_COMPLETE,0);return F.flush(),await zu(F,Se,4),F.bindBuffer(F.PIXEL_PACK_BUFFER,$t),F.getBufferSubData(F.PIXEL_PACK_BUFFER,0,rt),F.deleteBuffer($t),F.deleteSync(Se),rt}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(R,z=null,W=0){let X=Math.pow(2,-W),k=Math.floor(R.image.width*X),rt=Math.floor(R.image.height*X),dt=z!==null?z.x:0,bt=z!==null?z.y:0;Ht.setTexture2D(R,0),F.copyTexSubImage2D(F.TEXTURE_2D,W,0,0,dt,bt,k,rt),yt.unbindTexture()};let Pd=F.createFramebuffer(),Ld=F.createFramebuffer();this.copyTextureToTexture=function(R,z,W=null,X=null,k=0,rt=null){rt===null&&(k!==0?(Ms("WebGLRenderer: copyTextureToTexture function signature has changed to support src and dst mipmap levels."),rt=k,k=0):rt=0);let dt,bt,_t,Ut,Ot,It,$t,le,Se,xe=R.isCompressedTexture?R.mipmaps[rt]:R.image;if(W!==null)dt=W.max.x-W.min.x,bt=W.max.y-W.min.y,_t=W.isBox3?W.max.z-W.min.z:1,Ut=W.min.x,Ot=W.min.y,It=W.isBox3?W.min.z:0;else{let xn=Math.pow(2,-k);dt=Math.floor(xe.width*xn),bt=Math.floor(xe.height*xn),R.isDataArrayTexture?_t=xe.depth:R.isData3DTexture?_t=Math.floor(xe.depth*xn):_t=1,Ut=0,Ot=0,It=0}X!==null?($t=X.x,le=X.y,Se=X.z):($t=0,le=0,Se=0);let ue=Ct.convert(z.format),Lt=Ct.convert(z.type),Me;z.isData3DTexture?(Ht.setTexture3D(z,0),Me=F.TEXTURE_3D):z.isDataArrayTexture||z.isCompressedArrayTexture?(Ht.setTexture2DArray(z,0),Me=F.TEXTURE_2D_ARRAY):(Ht.setTexture2D(z,0),Me=F.TEXTURE_2D),F.pixelStorei(F.UNPACK_FLIP_Y_WEBGL,z.flipY),F.pixelStorei(F.UNPACK_PREMULTIPLY_ALPHA_WEBGL,z.premultiplyAlpha),F.pixelStorei(F.UNPACK_ALIGNMENT,z.unpackAlignment);let ne=F.getParameter(F.UNPACK_ROW_LENGTH),an=F.getParameter(F.UNPACK_IMAGE_HEIGHT),es=F.getParameter(F.UNPACK_SKIP_PIXELS),ln=F.getParameter(F.UNPACK_SKIP_ROWS),Zs=F.getParameter(F.UNPACK_SKIP_IMAGES);F.pixelStorei(F.UNPACK_ROW_LENGTH,xe.width),F.pixelStorei(F.UNPACK_IMAGE_HEIGHT,xe.height),F.pixelStorei(F.UNPACK_SKIP_PIXELS,Ut),F.pixelStorei(F.UNPACK_SKIP_ROWS,Ot),F.pixelStorei(F.UNPACK_SKIP_IMAGES,It);let be=R.isDataArrayTexture||R.isData3DTexture,gn=z.isDataArrayTexture||z.isData3DTexture;if(R.isDepthTexture){let xn=Mt.get(R),$e=Mt.get(z),nn=Mt.get(xn.__renderTarget),Al=Mt.get($e.__renderTarget);yt.bindFramebuffer(F.READ_FRAMEBUFFER,nn.__webglFramebuffer),yt.bindFramebuffer(F.DRAW_FRAMEBUFFER,Al.__webglFramebuffer);for(let Ii=0;Ii<_t;Ii++)be&&(F.framebufferTextureLayer(F.READ_FRAMEBUFFER,F.COLOR_ATTACHMENT0,Mt.get(R).__webglTexture,k,It+Ii),F.framebufferTextureLayer(F.DRAW_FRAMEBUFFER,F.COLOR_ATTACHMENT0,Mt.get(z).__webglTexture,rt,Se+Ii)),F.blitFramebuffer(Ut,Ot,dt,bt,$t,le,dt,bt,F.DEPTH_BUFFER_BIT,F.NEAREST);yt.bindFramebuffer(F.READ_FRAMEBUFFER,null),yt.bindFramebuffer(F.DRAW_FRAMEBUFFER,null)}else if(k!==0||R.isRenderTargetTexture||Mt.has(R)){let xn=Mt.get(R),$e=Mt.get(z);yt.bindFramebuffer(F.READ_FRAMEBUFFER,Pd),yt.bindFramebuffer(F.DRAW_FRAMEBUFFER,Ld);for(let nn=0;nn<_t;nn++)be?F.framebufferTextureLayer(F.READ_FRAMEBUFFER,F.COLOR_ATTACHMENT0,xn.__webglTexture,k,It+nn):F.framebufferTexture2D(F.READ_FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_2D,xn.__webglTexture,k),gn?F.framebufferTextureLayer(F.DRAW_FRAMEBUFFER,F.COLOR_ATTACHMENT0,$e.__webglTexture,rt,Se+nn):F.framebufferTexture2D(F.DRAW_FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_2D,$e.__webglTexture,rt),k!==0?F.blitFramebuffer(Ut,Ot,dt,bt,$t,le,dt,bt,F.COLOR_BUFFER_BIT,F.NEAREST):gn?F.copyTexSubImage3D(Me,rt,$t,le,Se+nn,Ut,Ot,dt,bt):F.copyTexSubImage2D(Me,rt,$t,le,Ut,Ot,dt,bt);yt.bindFramebuffer(F.READ_FRAMEBUFFER,null),yt.bindFramebuffer(F.DRAW_FRAMEBUFFER,null)}else gn?R.isDataTexture||R.isData3DTexture?F.texSubImage3D(Me,rt,$t,le,Se,dt,bt,_t,ue,Lt,xe.data):z.isCompressedArrayTexture?F.compressedTexSubImage3D(Me,rt,$t,le,Se,dt,bt,_t,ue,xe.data):F.texSubImage3D(Me,rt,$t,le,Se,dt,bt,_t,ue,Lt,xe):R.isDataTexture?F.texSubImage2D(F.TEXTURE_2D,rt,$t,le,dt,bt,ue,Lt,xe.data):R.isCompressedTexture?F.compressedTexSubImage2D(F.TEXTURE_2D,rt,$t,le,xe.width,xe.height,ue,xe.data):F.texSubImage2D(F.TEXTURE_2D,rt,$t,le,dt,bt,ue,Lt,xe);F.pixelStorei(F.UNPACK_ROW_LENGTH,ne),F.pixelStorei(F.UNPACK_IMAGE_HEIGHT,an),F.pixelStorei(F.UNPACK_SKIP_PIXELS,es),F.pixelStorei(F.UNPACK_SKIP_ROWS,ln),F.pixelStorei(F.UNPACK_SKIP_IMAGES,Zs),rt===0&&z.generateMipmaps&&F.generateMipmap(Me),yt.unbindTexture()},this.initRenderTarget=function(R){Mt.get(R).__webglFramebuffer===void 0&&Ht.setupRenderTarget(R)},this.initTexture=function(R){R.isCubeTexture?Ht.setTextureCube(R,0):R.isData3DTexture?Ht.setTexture3D(R,0):R.isDataArrayTexture||R.isCompressedArrayTexture?Ht.setTexture2DArray(R,0):Ht.setTexture2D(R,0),yt.unbindTexture()},this.resetState=function(){v=0,w=0,A=null,yt.reset(),ft.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Rn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;let e=this.getContext();e.drawingBufferColorSpace=te._getDrawingBufferColorSpace(t),e.unpackColorSpace=te._getUnpackColorSpace()}};var Gr=new U;function wn(i,t,e,n,s,r){let o=2*Math.PI*s/4,a=Math.max(r-2*s,0),l=Math.PI/4;Gr.copy(t),Gr[n]=0,Gr.normalize();let c=.5*o/(o+a),u=1-Gr.angleTo(i)/l;return Math.sign(Gr[e])===1?u*c:a/(o+a)+c+c*(1-u)}var sl=class i extends yn{constructor(t=1,e=1,n=1,s=2,r=.1){let o=s*2+1;if(r=Math.min(t/2,e/2,n/2,r),super(1,1,1,o,o,o),this.type="RoundedBoxGeometry",this.parameters={width:t,height:e,depth:n,segments:s,radius:r},o===1)return;let a=this.toNonIndexed();this.index=null,this.attributes.position=a.attributes.position,this.attributes.normal=a.attributes.normal,this.attributes.uv=a.attributes.uv;let l=new U,c=new U,u=new U(t,e,n).divideScalar(2).subScalar(r),h=this.attributes.position.array,d=this.attributes.normal.array,f=this.attributes.uv.array,g=h.length/6,x=new U,m=.5/o;for(let p=0,y=0;p<h.length;p+=3,y+=2)switch(l.fromArray(h,p),c.copy(l),c.x-=Math.sign(c.x)*m,c.y-=Math.sign(c.y)*m,c.z-=Math.sign(c.z)*m,c.normalize(),h[p+0]=u.x*Math.sign(l.x)+c.x*r,h[p+1]=u.y*Math.sign(l.y)+c.y*r,h[p+2]=u.z*Math.sign(l.z)+c.z*r,d[p+0]=c.x,d[p+1]=c.y,d[p+2]=c.z,Math.floor(p/g)){case 0:x.set(1,0,0),f[y+0]=wn(x,c,"z","y",r,n),f[y+1]=1-wn(x,c,"y","z",r,e);break;case 1:x.set(-1,0,0),f[y+0]=1-wn(x,c,"z","y",r,n),f[y+1]=1-wn(x,c,"y","z",r,e);break;case 2:x.set(0,1,0),f[y+0]=1-wn(x,c,"x","z",r,t),f[y+1]=wn(x,c,"z","x",r,n);break;case 3:x.set(0,-1,0),f[y+0]=1-wn(x,c,"x","z",r,t),f[y+1]=1-wn(x,c,"z","x",r,n);break;case 4:x.set(0,0,1),f[y+0]=1-wn(x,c,"x","y",r,t),f[y+1]=1-wn(x,c,"y","x",r,e);break;case 5:x.set(0,0,-1),f[y+0]=wn(x,c,"x","y",r,t),f[y+1]=1-wn(x,c,"y","x",r,e);break}}static fromJSON(t){return new i(t.width,t.height,t.depth,t.segments,t.radius)}};function vf(i,t=!1){let e=i[0].index!==null,n=new Set(Object.keys(i[0].attributes)),s=new Set(Object.keys(i[0].morphAttributes)),r={},o={},a=i[0].morphTargetsRelative,l=new de,c=0;for(let u=0;u<i.length;++u){let h=i[u],d=0;if(e!==(h.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(let f in h.attributes){if(!n.has(f))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+'. All geometries must have compatible attributes; make sure "'+f+'" attribute exists among all geometries, or in none of them.'),null;r[f]===void 0&&(r[f]=[]),r[f].push(h.attributes[f]),d++}if(d!==n.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+". Make sure all geometries have the same number of attributes."),null;if(a!==h.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(let f in h.morphAttributes){if(!s.has(f))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+".  .morphAttributes must be consistent throughout all geometries."),null;o[f]===void 0&&(o[f]=[]),o[f].push(h.morphAttributes[f])}if(t){let f;if(e)f=h.index.count;else if(h.attributes.position!==void 0)f=h.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+". The geometry must have either an index or a position attribute"),null;l.addGroup(c,f,u),c+=f}}if(e){let u=0,h=[];for(let d=0;d<i.length;++d){let f=i[d].index;for(let g=0;g<f.count;++g)h.push(f.getX(g)+u);u+=i[d].attributes.position.count}l.setIndex(h)}for(let u in r){let h=_f(r[u]);if(!h)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+u+" attribute."),null;l.setAttribute(u,h)}for(let u in o){let h=o[u][0].length;if(h===0)break;l.morphAttributes=l.morphAttributes||{},l.morphAttributes[u]=[];for(let d=0;d<h;++d){let f=[];for(let x=0;x<o[u].length;++x)f.push(o[u][x][d]);let g=_f(f);if(!g)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+u+" morphAttribute."),null;l.morphAttributes[u].push(g)}}return l}function _f(i){let t,e,n,s=-1,r=0;for(let c=0;c<i.length;++c){let u=i[c];if(t===void 0&&(t=u.array.constructor),t!==u.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(e===void 0&&(e=u.itemSize),e!==u.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(n===void 0&&(n=u.normalized),n!==u.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(s===-1&&(s=u.gpuType),s!==u.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;r+=u.count*e}let o=new t(r),a=new fe(o,e,n),l=0;for(let c=0;c<i.length;++c){let u=i[c];if(u.isInterleavedBufferAttribute){let h=l/e;for(let d=0,f=u.count;d<f;d++)for(let g=0;g<e;g++){let x=u.getComponent(d,g);a.setComponent(d+h,g,x)}}else o.set(u.array,l);l+=u.count*e}return s!==void 0&&(a.gpuType=s),a}var ie=(i,t,e)=>new U(i,t,e),yf=(i,t,e,n=0,s=0,r=0)=>(t.name=e,i.add(t),t.position.set(n,s,r),t),qt=(i,t,e,n,s)=>yf(i,new In,t,e,n,s),ve=(i,t,e,n,s=0,r=0,o=0)=>{let a=yf(i,new Te(t,e),n,s,r,o);return a.castShadow=!e.transparent&&e.isMeshStandardMaterial===!0,a.receiveShadow=e.isMeshStandardMaterial===!0,a};function on(i,t,e,n=!1){let s=[],r=[],o=[];for(let l=0;l<=t;l++)for(let c=0;c<=i;c++){let u=c/i,h=l/t,[d,f,g,x=u,m=h]=e(u,h,c,l);if(s.push(d,f,g),o.push(x,m),c&&l){let p=l*(i+1)+c,y=p-i-1,M=y-1,_=p-1;n?r.push(M,p,y,M,_,p):r.push(M,y,p,M,p,_)}}let a=new de;return a.setAttribute("position",new Jt(s,3)),a.setAttribute("uv",new Jt(o,2)),a.setIndex(r),a.computeVertexNormals(),a}function __(i,t=.01,e=6,n=i.length*2,s=!1){let r=new As(i.map(o=>ie(...o)),s);return new Er(r,n,t,e,s)}var v_=ie(0,1,0);function Gn(i,t,e=.01,n=e,s=8){let r=ie(...i),o=ie(...t),a=o.clone().sub(r),l=r.addScaledVector(a,.5);return new zn(n,e,a.length(),s).applyQuaternion(new vn().setFromUnitVectors(v_,a.normalize())).translate(...l.toArray())}function y_(i,t,e,n,s,r,o=0,a=null,l=1){let c=o?new sl(n,s,r,l,o):new yn(n,s,r);return a&&c.applyQuaternion(new vn().setFromEuler(new un(...a))),c.translate(i,t,e)}function M_(i,t,e,n,s,r,o=16){return new Hi(1,o,Math.max(6,Math.floor(o*.625))).scale(n,s,r).translate(i,t,e)}function Ve(i){if(i.length===1)return i[0];let t=i.every(e=>e.index);return vf(t?i:i.map(e=>e.index?e.toNonIndexed():e),!1)}var ae=class{constructor(){this.parts=new Map}push(t,...e){return this.parts.has(t)||this.parts.set(t,[]),this.parts.get(t).push(...e),this}box(t,...e){return this.push(t,y_(...e))}ball(t,...e){return this.push(t,M_(...e))}tube(t,...e){return this.push(t,__(...e))}beam(t,...e){return this.push(t,Gn(...e))}patch(t,...e){return this.push(t,on(...e))}build(t,e){for(let[n,s]of this.parts){let r=Ve(s);r.computeBoundingSphere(),ve(t,r,n,e+" \xB7 "+n.name)}return this.parts.clear(),t}};function dn(i,t,e){let n=i.onBeforeCompile,s=i.customProgramCacheKey();return i.onBeforeCompile=function(r,o){n.call(this,r,o),t(r)},i.customProgramCacheKey=()=>s+":"+e,i}function Os(i,t){return t.name=i,t}function pn(i,t,e=1,n={}){return Os(i,new ki({color:new Ft(t).multiplyScalar(e),...n}))}var Qt=11102230246251565e-32,Re=134217729,Wr=(3+8*Qt)*Qt;function Qi(i,t,e,n,s){let r,o,a,l,c=t[0],u=n[0],h=0,d=0;u>c==u>-c?(r=c,c=t[++h]):(r=u,u=n[++d]);let f=0;if(h<i&&d<e)for(u>c==u>-c?(o=c+r,a=r-(o-c),c=t[++h]):(o=u+r,a=r-(o-u),u=n[++d]),r=o,a!==0&&(s[f++]=a);h<i&&d<e;)u>c==u>-c?(o=r+c,l=o-r,a=r-(o-l)+(c-l),c=t[++h]):(o=r+u,l=o-r,a=r-(o-l)+(u-l),u=n[++d]),r=o,a!==0&&(s[f++]=a);for(;h<i;)o=r+c,l=o-r,a=r-(o-l)+(c-l),c=t[++h],r=o,a!==0&&(s[f++]=a);for(;d<e;)o=r+u,l=o-r,a=r-(o-l)+(u-l),u=n[++d],r=o,a!==0&&(s[f++]=a);return(r!==0||f===0)&&(s[f++]=r),f}function Xr(i,t){let e=t[0];for(let n=1;n<i;n++)e+=t[n];return e}function tt(i){return new Float64Array(i)}var b_=(3+16*Qt)*Qt,S_=(2+12*Qt)*Qt,w_=(9+64*Qt)*Qt*Qt,Bs=tt(4),Mf=tt(8),bf=tt(12),Sf=tt(16),Qe=tt(4);function T_(i,t,e,n,s,r,o){let a,l,c,u,h,d,f,g,x,m,p,y,M,_,S,v,w,A,b=i-s,T=e-s,C=t-r,I=n-r;_=b*I,d=Re*b,f=d-(d-b),g=b-f,d=Re*I,x=d-(d-I),m=I-x,S=g*m-(_-f*x-g*x-f*m),v=C*T,d=Re*C,f=d-(d-C),g=C-f,d=Re*T,x=d-(d-T),m=T-x,w=g*m-(v-f*x-g*x-f*m),p=S-w,h=S-p,Bs[0]=S-(p+h)+(h-w),y=_+p,h=y-_,M=_-(y-h)+(p-h),p=M-v,h=M-p,Bs[1]=M-(p+h)+(h-v),A=y+p,h=A-y,Bs[2]=y-(A-h)+(p-h),Bs[3]=A;let L=Xr(4,Bs),D=S_*o;if(L>=D||-L>=D||(h=i-b,a=i-(b+h)+(h-s),h=e-T,c=e-(T+h)+(h-s),h=t-C,l=t-(C+h)+(h-r),h=n-I,u=n-(I+h)+(h-r),a===0&&l===0&&c===0&&u===0)||(D=w_*o+Wr*Math.abs(L),L+=b*u+I*a-(C*c+T*l),L>=D||-L>=D))return L;_=a*I,d=Re*a,f=d-(d-a),g=a-f,d=Re*I,x=d-(d-I),m=I-x,S=g*m-(_-f*x-g*x-f*m),v=l*T,d=Re*l,f=d-(d-l),g=l-f,d=Re*T,x=d-(d-T),m=T-x,w=g*m-(v-f*x-g*x-f*m),p=S-w,h=S-p,Qe[0]=S-(p+h)+(h-w),y=_+p,h=y-_,M=_-(y-h)+(p-h),p=M-v,h=M-p,Qe[1]=M-(p+h)+(h-v),A=y+p,h=A-y,Qe[2]=y-(A-h)+(p-h),Qe[3]=A;let O=Qi(4,Bs,4,Qe,Mf);_=b*u,d=Re*b,f=d-(d-b),g=b-f,d=Re*u,x=d-(d-u),m=u-x,S=g*m-(_-f*x-g*x-f*m),v=C*c,d=Re*C,f=d-(d-C),g=C-f,d=Re*c,x=d-(d-c),m=c-x,w=g*m-(v-f*x-g*x-f*m),p=S-w,h=S-p,Qe[0]=S-(p+h)+(h-w),y=_+p,h=y-_,M=_-(y-h)+(p-h),p=M-v,h=M-p,Qe[1]=M-(p+h)+(h-v),A=y+p,h=A-y,Qe[2]=y-(A-h)+(p-h),Qe[3]=A;let N=Qi(O,Mf,4,Qe,bf);_=a*u,d=Re*a,f=d-(d-a),g=a-f,d=Re*u,x=d-(d-u),m=u-x,S=g*m-(_-f*x-g*x-f*m),v=l*c,d=Re*l,f=d-(d-l),g=l-f,d=Re*c,x=d-(d-c),m=c-x,w=g*m-(v-f*x-g*x-f*m),p=S-w,h=S-p,Qe[0]=S-(p+h)+(h-w),y=_+p,h=y-_,M=_-(y-h)+(p-h),p=M-v,h=M-p,Qe[1]=M-(p+h)+(h-v),A=y+p,h=A-y,Qe[2]=y-(A-h)+(p-h),Qe[3]=A;let G=Qi(N,bf,4,Qe,Sf);return Sf[G-1]}function zs(i,t,e,n,s,r){let o=(t-r)*(e-s),a=(i-s)*(n-r),l=o-a,c=Math.abs(o+a);return Math.abs(l)>=b_*c?l:-T_(i,t,e,n,s,r,c)}var KM=(7+56*Qt)*Qt,jM=(3+28*Qt)*Qt,QM=(26+288*Qt)*Qt*Qt,tb=tt(4),eb=tt(4),nb=tt(4),ib=tt(4),sb=tt(4),rb=tt(4),ob=tt(4),ab=tt(4),lb=tt(4),cb=tt(8),hb=tt(8),ub=tt(8),fb=tt(4),db=tt(8),pb=tt(8),mb=tt(16),gb=tt(12),xb=tt(192),_b=tt(192);var Mb=(10+96*Qt)*Qt,bb=(4+48*Qt)*Qt,Sb=(44+576*Qt)*Qt*Qt,wb=tt(4),Tb=tt(4),Ab=tt(4),Eb=tt(4),Cb=tt(4),Rb=tt(4),Ib=tt(4),Pb=tt(4),Lb=tt(8),Db=tt(8),Ub=tt(8),Nb=tt(8),Fb=tt(8),Ob=tt(8),Bb=tt(8),zb=tt(8),kb=tt(8),Vb=tt(4),Hb=tt(4),Gb=tt(4),Wb=tt(8),Xb=tt(16),qb=tt(16),Yb=tt(16),Zb=tt(32),$b=tt(32),Jb=tt(48),Kb=tt(64),jb=tt(1152),Qb=tt(1152);var iS=(16+224*Qt)*Qt,sS=(5+72*Qt)*Qt,rS=(71+1408*Qt)*Qt*Qt,oS=tt(4),aS=tt(4),lS=tt(4),cS=tt(4),hS=tt(4),uS=tt(4),fS=tt(4),dS=tt(4),pS=tt(4),mS=tt(4),gS=tt(24),xS=tt(24),_S=tt(24),vS=tt(24),yS=tt(24),MS=tt(24),bS=tt(24),SS=tt(24),wS=tt(24),TS=tt(24),AS=tt(1152),ES=tt(1152),CS=tt(1152),RS=tt(1152),IS=tt(1152),PS=tt(2304),LS=tt(2304),DS=tt(3456),US=tt(5760),NS=tt(8),FS=tt(8),OS=tt(8),BS=tt(16),zS=tt(24),kS=tt(48),VS=tt(48),HS=tt(96),GS=tt(192),WS=tt(384),XS=tt(384),qS=tt(384),YS=tt(768);var ZS=tt(96),$S=tt(96),JS=tt(96),KS=tt(1152);var Tf=Math.pow(2,-52),rl=new Uint32Array(512),Yr=class i{static from(t,e=P_,n=L_){let s=t.length,r=new Float64Array(s*2);for(let o=0;o<s;o++){let a=t[o];r[2*o]=e(a),r[2*o+1]=n(a)}return new i(r)}constructor(t){let e=t.length>>1;if(e>0&&typeof t[0]!="number")throw new Error("Expected coords to contain numbers.");this.coords=t;let n=Math.max(2*e-5,0);this._triangles=new Uint32Array(n*3),this._halfedges=new Int32Array(n*3),this._hashSize=Math.ceil(Math.sqrt(e)),this._hullPrev=new Uint32Array(e),this._hullNext=new Uint32Array(e),this._hullTri=new Uint32Array(e),this._hullHash=new Int32Array(this._hashSize),this._ids=new Uint32Array(e),this._dists=new Float64Array(e),this.update()}update(){let{coords:t,_hullPrev:e,_hullNext:n,_hullTri:s,_hullHash:r}=this,o=t.length>>1,a=1/0,l=1/0,c=-1/0,u=-1/0;for(let b=0;b<o;b++){let T=t[2*b],C=t[2*b+1];T<a&&(a=T),C<l&&(l=C),T>c&&(c=T),C>u&&(u=C),this._ids[b]=b}let h=(a+c)/2,d=(l+u)/2,f,g,x;for(let b=0,T=1/0;b<o;b++){let C=$c(h,d,t[2*b],t[2*b+1]);C<T&&(f=b,T=C)}let m=t[2*f],p=t[2*f+1];for(let b=0,T=1/0;b<o;b++){if(b===f)continue;let C=$c(m,p,t[2*b],t[2*b+1]);C<T&&C>0&&(g=b,T=C)}let y=t[2*g],M=t[2*g+1],_=1/0;for(let b=0;b<o;b++){if(b===f||b===g)continue;let T=R_(m,p,y,M,t[2*b],t[2*b+1]);T<_&&(x=b,_=T)}let S=t[2*x],v=t[2*x+1];if(_===1/0){for(let C=0;C<o;C++)this._dists[C]=t[2*C]-t[0]||t[2*C+1]-t[1];ks(this._ids,this._dists,0,o-1);let b=new Uint32Array(o),T=0;for(let C=0,I=-1/0;C<o;C++){let L=this._ids[C],D=this._dists[L];D>I&&(b[T++]=L,I=D)}this.hull=b.subarray(0,T),this.triangles=new Uint32Array(0),this.halfedges=new Uint32Array(0);return}if(zs(m,p,y,M,S,v)<0){let b=g,T=y,C=M;g=x,y=S,M=v,x=b,S=T,v=C}let w=I_(m,p,y,M,S,v);this._cx=w.x,this._cy=w.y;for(let b=0;b<o;b++)this._dists[b]=$c(t[2*b],t[2*b+1],w.x,w.y);ks(this._ids,this._dists,0,o-1),this._hullStart=f;let A=3;n[f]=e[x]=g,n[g]=e[f]=x,n[x]=e[g]=f,s[f]=0,s[g]=1,s[x]=2,r.fill(-1),r[this._hashKey(m,p)]=f,r[this._hashKey(y,M)]=g,r[this._hashKey(S,v)]=x,this.trianglesLen=0,this._addTriangle(f,g,x,-1,-1,-1);for(let b=0,T,C;b<this._ids.length;b++){let I=this._ids[b],L=t[2*I],D=t[2*I+1];if(b>0&&Math.abs(L-T)<=Tf&&Math.abs(D-C)<=Tf||(T=L,C=D,I===f||I===g||I===x))continue;let O=0;for(let Z=0,it=this._hashKey(L,D);Z<this._hashSize&&(O=r[(it+Z)%this._hashSize],!(O!==-1&&O!==n[O]));Z++);O=e[O];let N=O,G;for(;G=n[N],zs(L,D,t[2*N],t[2*N+1],t[2*G],t[2*G+1])>=0;)if(N=G,N===O){N=-1;break}if(N===-1)continue;let V=this._addTriangle(N,I,n[N],-1,-1,s[N]);s[I]=this._legalize(V+2),s[N]=V,A++;let q=n[N];for(;G=n[q],zs(L,D,t[2*q],t[2*q+1],t[2*G],t[2*G+1])<0;)V=this._addTriangle(q,I,G,s[I],-1,s[q]),s[I]=this._legalize(V+2),n[q]=q,A--,q=G;if(N===O)for(;G=e[N],zs(L,D,t[2*G],t[2*G+1],t[2*N],t[2*N+1])<0;)V=this._addTriangle(G,I,N,-1,s[N],s[G]),this._legalize(V+2),s[G]=V,n[N]=N,A--,N=G;this._hullStart=e[I]=N,n[N]=e[q]=I,n[I]=q,r[this._hashKey(L,D)]=I,r[this._hashKey(t[2*N],t[2*N+1])]=N}this.hull=new Uint32Array(A);for(let b=0,T=this._hullStart;b<A;b++)this.hull[b]=T,T=n[T];this.triangles=this._triangles.subarray(0,this.trianglesLen),this.halfedges=this._halfedges.subarray(0,this.trianglesLen)}_hashKey(t,e){return Math.floor(E_(t-this._cx,e-this._cy)*this._hashSize)%this._hashSize}_legalize(t){let{_triangles:e,_halfedges:n,coords:s}=this,r=0,o=0;for(;;){let a=n[t],l=t-t%3;if(o=l+(t+2)%3,a===-1){if(r===0)break;t=rl[--r];continue}let c=a-a%3,u=l+(t+1)%3,h=c+(a+2)%3,d=e[o],f=e[t],g=e[u],x=e[h];if(C_(s[2*d],s[2*d+1],s[2*f],s[2*f+1],s[2*g],s[2*g+1],s[2*x],s[2*x+1])){e[t]=x,e[a]=d;let p=n[h];if(p===-1){let M=this._hullStart;do{if(this._hullTri[M]===h){this._hullTri[M]=t;break}M=this._hullPrev[M]}while(M!==this._hullStart)}this._link(t,p),this._link(a,n[o]),this._link(o,h);let y=c+(a+1)%3;r<rl.length&&(rl[r++]=y)}else{if(r===0)break;t=rl[--r]}}return o}_link(t,e){this._halfedges[t]=e,e!==-1&&(this._halfedges[e]=t)}_addTriangle(t,e,n,s,r,o){let a=this.trianglesLen;return this._triangles[a]=t,this._triangles[a+1]=e,this._triangles[a+2]=n,this._link(a,s),this._link(a+1,r),this._link(a+2,o),this.trianglesLen+=3,a}};function E_(i,t){let e=i/(Math.abs(i)+Math.abs(t));return(t>0?3-e:1+e)/4}function $c(i,t,e,n){let s=i-e,r=t-n;return s*s+r*r}function C_(i,t,e,n,s,r,o,a){let l=i-o,c=t-a,u=e-o,h=n-a,d=s-o,f=r-a,g=l*l+c*c,x=u*u+h*h,m=d*d+f*f;return l*(h*m-x*f)-c*(u*m-x*d)+g*(u*f-h*d)<0}function R_(i,t,e,n,s,r){let o=e-i,a=n-t,l=s-i,c=r-t,u=o*o+a*a,h=l*l+c*c,d=.5/(o*c-a*l),f=(c*u-a*h)*d,g=(o*h-l*u)*d;return f*f+g*g}function I_(i,t,e,n,s,r){let o=e-i,a=n-t,l=s-i,c=r-t,u=o*o+a*a,h=l*l+c*c,d=.5/(o*c-a*l),f=i+(c*u-a*h)*d,g=t+(o*h-l*u)*d;return{x:f,y:g}}function ks(i,t,e,n){if(n-e<=20)for(let s=e+1;s<=n;s++){let r=i[s],o=t[r],a=s-1;for(;a>=e&&t[i[a]]>o;)i[a+1]=i[a--];i[a+1]=r}else{let s=e+n>>1,r=e+1,o=n;qr(i,s,r),t[i[e]]>t[i[n]]&&qr(i,e,n),t[i[r]]>t[i[n]]&&qr(i,r,n),t[i[e]]>t[i[r]]&&qr(i,e,r);let a=i[r],l=t[a];for(;;){do r++;while(t[i[r]]<l);do o--;while(t[i[o]]>l);if(o<r)break;qr(i,r,o)}i[e+1]=i[o],i[o]=a,n-r+1>=o-e?(ks(i,t,r,n),ks(i,t,e,o-1)):(ks(i,t,e,o-1),ks(i,t,r,n))}}function qr(i,t,e){let n=i[t];i[t]=i[e],i[e]=n}function P_(i){return i[0]}function L_(i){return i[1]}var Tt=(i,t=0,e=1)=>Math.min(e,Math.max(t,i)),K=(i,t,e)=>i+(t-i)*e,gt=(i,t,e)=>{let n=Tt((e-i)/(t-i));return n*n*(3-2*n)},Tn=(i,t)=>(i%t+t)%t,Un=i=>Tn(i+Math.PI,2*Math.PI)-Math.PI;function Ae(i){return()=>(i=Math.imul(1664525,i)+1013904223|0,(i>>>0)/4294967296)}function Af(i){let t=i.points,e=t.length,n=[],s=[],r=0,o;for(let w=0;w<=e*160;w++){let A=Math.floor(w/160),b=w/160-A,T=1-b,C=[T*T*T,4-6*b*b+3*b**3,1+3*b+3*b*b-3*b**3,b**3],[I,L,D,O,N]=t[0].map((G,V)=>C.reduce((q,Z,it)=>q+Z*t[Tn(A+it-1,e)][V]/6,0));o&&(r+=Math.hypot(I-o.x,L-o.y,D-o.z)),w%160===0&&n.push(r),s.push(o={x:I,y:L,z:D,w:O/2,b:Math.tan(N*Math.PI/180),s:r})}let a=Math.ceil(r/1.05),l=r/a,c=[],u=w=>c[Tn(w,a)],h=(w,A)=>Tn(w-A+r*.5,r)-r*.5;for(let w=0,A=0;w<a;w++){let b=w*l;for(;s[A+1].s<b;)A++;let T=s[A],C=s[A+1],I={s:b,i:w};for(let L of["x","y","z","b","w"])I[L]=K(T[L],C[L],(b-T.s)/(C.s-T.s));c.push(I)}for(let w=0;w<a;w++){let A=u(w),b=u(w-1),T=u(w+1);A.h=Math.atan2(T.x-b.x,b.z-T.z),A.rx=Math.cos(A.h),A.rz=Math.sin(A.h),A.grade=(T.y-b.y)/Math.hypot(T.x-b.x,T.z-b.z)}for(let w=0;w<a;w++)u(w).k=Un(u(w+2).h-u(w-2).h)/(4*l);let d=i.zones.map(([w,A])=>n[A]),[,f,g,x]=d,m=n[i.bridge.knot],p=i.bridge.span;function y(w){return w=Tn(w,r),w<f||w>r-68?1:w<g?2:w<x?3:4}function M(w,A=0){let b=Tn(w,r),T=b/l,C=Math.floor(T),I=u(C),L=u(C+1),D=T-C,O=K(I.rx,L.rx,D),N=K(I.rz,L.rz,D),G=K(I.b,L.b,D);return{s:b,l:A,i:I.i,x:K(I.x,L.x,D)+A*O,y:K(I.y,L.y,D)+A*G,z:K(I.z,L.z,D)+A*N,rx:O,rz:N,h:Math.atan2(N,O),b:G,w:K(I.w,L.w,D),k:K(I.k,L.k,D),grade:K(I.grade,L.grade,D)}}function _(w,A,b){let T=1/0,C=0;if(b===void 0)for(let O=0;O<a;O+=6){let N=c[O],G=(w-N.x)**2+(A-N.z)**2;G<T&&(T=G,C=O)}else C=Math.round(b/l);let I=1/0,L;for(let O=C-5;O<=C+5;O++){let N=u(O),G=u(O+1),V=G.x-N.x,q=G.z-N.z,Z=Tt(((w-N.x)*V+(A-N.z)*q)/(V*V+q*q)),it=(w-N.x-V*Z)**2+(A-N.z-q*Z)**2;it<I&&(I=it,L=(O+Z)*l)}let D=M(L);return D.l=(w-D.x)*D.rx+(A-D.z)*D.rz,D.dist=Math.sqrt(I),D}return{cfg:i,pose:M,near:_,points:c,knots:n,at:u,delta:h,ds:l,count:a,length:r,zone:y,zones:d,z2:f,z3:g,z4:x,village:w=>gt(g-18,g+2,w)*(1-gt(x-6,x+14,w)),bridge:m,span:p,deck:w=>Math.abs(w-m)<p/2}}var Vs=8,Ef=(i,t)=>i+8192*t,ol=class{constructor(t,e,n){this.xyz=new Float32Array(t),this.index=new Uint32Array(e),this.attr=new Float32Array(n),this.bins=new Map;let s=this.xyz;for(let r=0;r<e.length;r+=3){let o=e[r]*3,a=e[r+1]*3,l=e[r+2]*3,c=Math.floor(Math.min(s[o],s[a],s[l])/Vs),u=Math.floor(Math.max(s[o],s[a],s[l])/Vs),h=Math.floor(Math.min(s[o+2],s[a+2],s[l+2])/Vs),d=Math.floor(Math.max(s[o+2],s[a+2],s[l+2])/Vs);for(let f=h;f<=d;f++)for(let g=c;g<=u;g++){let x=Ef(g,f),m=this.bins.get(x);m||this.bins.set(x,m=[]),m.push(r)}}}ray(t,e){let n=this.bins.get(Ef(Math.floor(t/Vs),Math.floor(e/Vs)));if(!n)return-1/0;let s=this.xyz,r=this.index,o=-1/0;for(let a=0;a<n.length;a++){let l=n[a],c=r[l]*3,u=r[l+1]*3,h=r[l+2]*3,d=s[c],f=s[c+2],g=s[u]-d,x=s[u+2]-f,m=s[h]-d,p=s[h+2]-f,y=g*p-x*m,M=((t-d)*p-(e-f)*m)/y;if(M<-1e-5||M>1.00001)continue;let _=((e-f)*g-(t-d)*x)/y;_<-1e-5||M+_>1.00001||(o=Math.max(o,s[c+1]+M*(s[u+1]-s[c+1])+_*(s[h+1]-s[c+1])))}return o}},Hs=1.38;function D_(i){let t=[],e=[],n=[],s=[[],[]];for(let o=0;o<=i.count;o++){let a=i.at(o),l=o*i.ds,c=a.w,u=i.village(l)*.125,h=t.length/3,d=0;for(let f of[-c-Hs,-c-.18,-c-.041,-c,0,c,c+.041,c+.18,c+Hs]){let g=Math.abs(f)-c,x=a.x+a.rx*f,m=a.y+a.b*f+u*Tt((g-.04)/.138),p=a.z+a.rz*f;if(t.push(x,m,p),n.push(f,l,c,g>.02?1:0),(d===0||d===8)&&o<i.count&&s[d===0?0:1].push({x,y:m,z:p,s:l,p:a}),d&&o){let y=h+d;e.push(y-10,y-9,y,y-10,y,y-1)}d++}}let r=new ol(t,e,n);return r.sides=s,r}function U_(i,t){let{z2:e,z3:n,z4:s,length:r,bridge:o,span:a}=i,l=Ae(i.cfg.seed),c=[],u=[],h=[],d=[],f={x0:1/0,z0:1/0,x1:-1/0,z1:-1/0};for(let[y,M]of t.sides.entries())for(let _ of M){let S=_.p,v=Math.abs(_.s-o),w=_.y;v<a/2&&(w-=gt(a/2,a/2-15,v)*15),c.push(_.x,_.z),u.push(_.x,w,_.z),d.push(y);let A=1-gt(e-22,e+80,_.s>r-115?_.s-r:_.s);h.push(A*(1-y*.58),0,i.village(_.s),0),f.x0=Math.min(f.x0,_.x),f.z0=Math.min(f.z0,_.z),f.x1=Math.max(f.x1,_.x),f.z1=Math.max(f.z1,_.z)}function g(y,M,_){let S=i.near(y,M),{s:v,w,l:A}=S,b=S.dist-w-Hs;if(b<1.05)return;let T=_<=3.1;if(T&&b>69||!T&&b<68)return;let C=A>0?1:-1,I=S.y+(w+Hs)*C*S.b+i.village(v)*.125,L=v>r-115?v-r:v,D=(1-gt(e-22,e+80,L))*gt(-116,-45,L),O=gt(e-18,e+88,v)*(1-gt(n-68,n+15,v)),N=i.village(v),G=Math.sin(v*.042),V=Math.sin(v*.013+1.8),q=Math.sin(v*.19+1),Z=Math.sin(y*.057+M*.031)*Math.sin(M*.073)+.36*Math.sin(M*.28-y*.09),it=Z*.74+.23*q+.19*(l()-.5),xt=gt(0,8,b),Bt=S.b*C*Math.min(b,3),ee=I+Bt+xt*(.23*it+Math.max(0,b-4)*.13),Zt=I+Bt+xt*(Tt(b-2,0,54)*(.21+.11*V)+1.8*it+1.65*G),$=I+Bt+(it*.31-.012*b)*xt,et=31+5*V+3*G;$=K($,1.35+it*.16,gt(0,et*.57,b)),$=K($,.08*(et-b)+.08*Z,gt(et*.45,et*.76,b)),$-=Math.max(0,b-et)*.11;let ht=Zt;if(C===1){let Pt=I+Bt+xt*(it*2.4+Math.max(0,Math.min(26,b-3.6))*1.37*(.85+.2*V)+2.2*G);ht=K(ht,Pt,O),ht=K(ht,ee,N),ht=K(ht,I+Bt+xt*(it*.64+.072*b),D)}else{let Pt=2.7*Math.sin(v*.231)+1.64*Math.sin(v*.488+1.3),yt=3.01+1.833*Math.sin(v*.15)+.65*Math.sin(v*.393),he=gt(yt,36+10*V+7*G+Pt,b),Mt=.75*Math.sin(y*.29+M*.14)+.55*Math.cos(M*.39-y*.064)+1.83*Z,Ht=K(I+Bt,-5,he)+(it*1.75+Mt*1.631)*xt*(1-he);ht=K(ht,Ht,O),ht=K(ht,I+Bt-xt*(.06*b-.27*Z),N),ht=K(ht,$,D)}let Dt=(y-f.x0)/(f.x1-f.x0),St=(M-f.z0)/(f.z1-f.z0),Yt=24+49*gt(.01,.47,Dt)+12*Math.sin(11*Dt+St*3)+12*Math.sin(19*St+1.4)+6*Math.sin(y*.036+2*Math.sin(M*.029))+2.6*Z,Fe=K(-12,Yt+32*Math.sin(Dt*10),gt(.39,.74,Dt)*gt(-.14,.11,St)*gt(1.32,.98,St)),F=S.l>0?Yt:Fe;ht=K(ht,F,gt(37,129+21*Math.sin(.017*M+.011*y),b));let pe=1-gt(a*.5-15,a*.5+6,Math.abs(v-o)+Z*2.7);ht-=pe*(1-gt(21,85,b))*15;let kt=O*gt(1.15,6.5,b);c.push(y,M),u.push(y,ht,M),h.push(D*(C<0?1:.42*(1-gt(0,18,b))),kt,N*(1-gt(4,14,b)),b)}for(let y of[3,11]){let M=y===3?75:620;for(let _=f.x0-M;_<f.x1+M;_+=y)for(let S=f.z0-M;S<f.z1+M;S+=y)g(_+(l()-.5)*y*.66,S+(l()-.5)*y*.66,y)}let x=[],m=new Yr(new Float64Array(c)).triangles;for(let y=0;y<m.length;y+=3){let M=m[y],_=m[y+1],S=m[y+2];if(M<d.length&&_<d.length&&S<d.length)if(d[M]!==d[_]||d[S]!==d[M]){let v=i.at(M).s;if(!i.deck(v))continue}else{let v=i.at(M),w=(c[2*M]+c[2*_]+c[2*S])/3,A=(c[2*M+1]+c[2*_+1]+c[2*S+1])/3,b=i.near(w,A,v.s);if(b.dist<b.w+Hs&&!i.deck(b.s))continue}x.push(M,_,S)}let p=new ol(u,x,h);return p.box=f,p}function Cf(i){let t=Af(i),e=D_(t),n=U_(t,e),s=(h,d)=>{let f=e.ray(h,d);return Number.isFinite(f)?f:n.ray(h,d)},r=(h,d=0)=>{let f=t.pose(h,d);return f.y=s(f.x,f.z),f},o=(h,d)=>{let f=t.pose(h),g=2.68;return t.zone(h)===1&&d<0&&(g=1.22),(t.zone(h)===2&&d<0||Math.abs(h-t.bridge)<t.span/2+6)&&(g=.98),t.zone(h)===3&&(g=2.65),f.w+g},a=[],l=Math.ceil(t.length/i.gateSpacing);for(let h=0;h<l;h++)a.push(r(i.finish+h*t.length/l));let c=t.points.map(h=>({...h,target:Tt(-h.k*96,-2.6,2.6)}));return{r:t,road:e,terrain:n,ray:s,ground:r,limit:o,gates:a,line:c,obstacles:[],buildings:[],props:[],edge:Hs}}function Jc(i,t,e=.08){for(let n of[i,t])for(let[s,r]of[[n.rx,n.rz],[-n.rz,n.rx]]){let o=a=>a.hx*Math.abs(a.rx*s+a.rz*r)+a.hz*Math.abs(a.rz*s-a.rx*r);if(Math.abs((i.x-t.x)*s+(i.z-t.z)*r)>=o(i)+o(t)+e)return!1}return!0}function Wn(i,t){if(!t.hx){let s=i.near(t.x,t.z);return s.dist-s.w-(t.radius||0)}let e=1/0,n=(s,r)=>{let o=t.x+t.rx*s-t.rz*r,a=t.z+t.rz*s+t.rx*r,l=i.near(o,a);e=Math.min(e,l.dist-l.w)};for(let s=0;s<=12;s++)for(let r of[-1,1])n((s/6-1)*t.hx,r*t.hz),n(r*t.hx,(s/6-1)*t.hz);return e}function Rf(i){let{r:t,road:e,terrain:n,obstacles:s,buildings:r,gates:o,edge:a}=i,l=[],c={length:t.length,edgeStep:0,bank:0,grade:0,minRadius:1/0,poke:0,baseError:0,groundTests:0,obstacles:s.length,buildings:r.length,checkpoints:o.length},u=(h,d)=>{l.length<25&&l.push(h+" at "+d)};for(let h of t.points){c.bank=Math.max(c.bank,Math.abs(Math.atan(h.b)*180/Math.PI)),c.grade=Math.max(c.grade,Math.abs(h.grade)),c.minRadius=Math.min(c.minRadius,1/Math.abs(h.k));for(let d of[0,.5]){let f=t.pose(h.s+d*t.ds);for(let g of[-1,-.6,0,.6,1]){let x=f.x+f.w*g*f.rx,m=f.z+f.w*g*f.rz,p=e.ray(x,m),y=n.ray(x,m);c.groundTests++,Number.isFinite(p)||u("road hole",f.s),y>p+.02&&u("terrain penetration",f.s),c.poke=Math.max(c.poke,y-p)}for(let g of[-1,1]){if(Math.abs(f.s-t.bridge)<t.span/2+1.1)continue;let x=e.sides[g===-1?0:1],m=x[h.i],p=x[(h.i+1)%t.count],y=K(m.x,p.x,d)+f.rx*g*.001,M=K(m.z,p.z,d)+f.rz*g*.001,_=Math.abs(n.ray(y,M)-K(m.y,p.y,d));_<=.15||u("open terrain seam",f.s),c.edgeStep=Math.max(c.edgeStep,_)}}}c.length>=2500&&c.length<=3500||u("track length",c.length),(c.bank>12||c.grade>.14||c.minRadius<25)&&u("undrivable geometry",JSON.stringify(c));for(let h of s)if(h.rigid&&Wn(t,h)<3&&u("rigid obstacle too close",h.id),!h.foundation&&h.kind!=="rock"){let d=Math.abs(i.ray(h.x,h.z)-h.y);c.baseError=Math.max(c.baseError,d),d<=.3||u("bad ground contact",h.id)}for(let[h,d]of r.entries())for(let f=0;f<h;f++)Jc(d,r[f])&&u("building overlap",d.id+"/"+r[f].id);for(let[h,d]of o.entries()){let f=t.near(d.x,d.z);(f.dist>f.w||Math.abs(d.y-i.ray(d.x,d.z))>.02||Math.abs(t.delta(f.s,t.cfg.finish+h*t.length/o.length))>.06)&&u("bad gate",h)}if(l.length)throw Error(JSON.stringify({errors:l,stats:c}));return c}var Xn=1/120,Gs=[{name:"Veloce",trim:"GT \u2022 4.2",front:1.34,rear:1.31,track:.821,radius:.348,length:4.54,top:48.3,thrust:6.12,grip:1},{name:"Rivale",trim:"RS \u2022 2.8",front:1.29,rear:1.27,track:.803,radius:.343,length:4.23,top:47.4,thrust:6.46,grip:1.035}],If=Math.atan,ye=Math.abs,Kc=[0,14.5,22.6,30.1,37.2,43.7,50.6],Pf=i=>K(.529,.052,gt(12,41,ye(i)))*(1-.16*gt(42,54,ye(i))),N_=(i,t)=>Math.sign(i)*Math.pow(ye(i),1.34)*Pf(t),Lf=(i,t)=>Math.sign(i)*Math.pow(Tt(ye(i)/Pf(t)),1/1.34),Df=i=>({throttle:+(i.has("KeyW")||i.has("ArrowUp")),brake:+(i.has("KeyS")||i.has("ArrowDown")),axis:+(i.has("KeyD")||i.has("ArrowRight"))-+(i.has("KeyA")||i.has("ArrowLeft")),boost:i.has("ShiftLeft")||i.has("ShiftRight")});function Ws(i,t=0,e=0,n=0,s=0){let o={...i.ground(t,e),id:n,type:s,m:Gs[s],v:0,side:0,yaw:0,steer:0,axis:0,roll:0,pitch:0,bank:0,grade:0,spin:0,travel:[0,0,0,0],gear:1,rpm:975,shift:0,boost:0,tank:1,empty:!1,throttle:0,brake:0,slip:0,slide:0,hit:0,impact:0,scrape:0,off:0,stuck:0,air:0,valid:t,odo:t,slow:0,distToEdge:0,events:[],checks:0,worst:0,minClear:1/0,steerTime:0,contacts:0,barriers:0,ground:"asphalt"};return Uf(i,o),o}function al(i,t,e){let n=i.ground(t.valid,0);Object.assign(t,n,{v:0,side:0,yaw:0,steer:0,axis:0,off:0,stuck:0,spin:0,pitch:0,roll:0}),t.events.push({type:"reset",reason:e,s:t.valid})}function Uf(i,t){let{ray:e}=i,{x:n,z:s,h:r,m:o}=t,a=Math.cos(r),l=Math.sin(r),c=e(n,s),u=0,h=0,d=0;for(let p=0;p<4;p++){let y=p>1?-o.rear:o.front,M=p%2?o.track:-o.track,_=e(n+l*y+a*M,s-a*y+l*M);if(!Number.isFinite(_)){al(i,t,"outside");return}u+=_*.25,h+=p>1?-_:_,d+=p%2?_:-_,t.travel[p]=_}let f=h/(2*(o.front+o.rear)),g=d/(4*o.track);t.grade=Math.atan(f),t.bank=Math.atan(g);let x=u-f*(o.front-o.rear)*.5;t.y=x;let m=x+.124-c;for(let p=0;p<4;p++){let y=t.travel[p]-x-f*(p>1?-o.rear:o.front)-g*(p%2?o.track:-o.track);t.travel[p]=Tt(y,-.078,.078),t.worst=Math.max(t.worst,ye(t.travel[p]-y)),m=Math.min(m,.124-y)}t.checks+=4,t.minClear=Math.min(t.minClear,m),(!Number.isFinite(m)||m<-.005)&&al(i,t,"penetration")}function ll(i,t,e=Xn){let n=i.r.near(t.x,t.z,t.s),s=Math.sign(n.l)||1,r=Un(t.h-n.h),o=Math.cos(r),a=Math.sin(r),l=.963*ye(o)+t.m.length*.5*ye(a),c=i.limit(n.s,s),u=ye(n.l)+l-c;if(t.distToEdge=n.w-ye(n.l),t.scrape=0,u>0){if(u>1.1){al(i,t,"tunnel");return}t.x-=s*n.rx*u,t.z-=s*n.rz*u,n.l-=s*u;let h=(t.v*a+t.side*o)*s;if(h>0){let d=h*1.18;t.v-=s*a*d,t.side-=s*o*d,t.yaw-=s*Math.sign(t.v)*Math.sign(r*s||1)*Math.min(.58,h*.19),t.v*=1-.68*e,t.barriers++,t.scrape=Tt(ye(t.v)*.06),h>1.25&&t.hit<=0&&(t.impact=h,t.hit=.27)}}t.odo+=i.r.delta(n.s,t.s),t.s=n.s,t.l=n.l,t.i=n.i,t.ground=t.distToEdge>.45?"asphalt":t.distToEdge>-.25||i.r.zone(n.s)===3?"curb":i.r.zone(n.s)===1?"sand":"dirt",t.distToEdge<-.1?t.off+=e:(t.off=0,t.distToEdge>1.2&&ye(r)<.24&&(t.valid=t.s)),ye(t.v)<.28&&t.throttle>.78?t.stuck+=e:t.stuck=0,(t.off>3||t.stuck>3||ye(t.bank+t.roll)>1.65)&&al(i,t,t.off>3?"offtrack":t.stuck>3?"stuck":"flipped"),Uf(i,t)}function Nf(i,t,e,n=Xn){let s=t.m,r=s.front+s.rear,o=ye(t.v),a=Tt(e.throttle),l=Tt(e.brake),c=Tt(e.axis,-1,1);t.axis+=Tt(c-t.axis,-1,1)*(1-Math.exp(-n*(c===0?13:K(8,5.5,gt(14,40,o))))),t.steer=N_(t.axis,o),t.throttle=a,t.brake=l,t.impact=0,t.hit=Math.max(0,t.hit-n);let u=Tt((.82-t.distToEdge)/1.65);(!e.boost||t.tank>.13)&&(t.empty=!1);let h=e.boost&&!t.empty&&t.tank>0&&a>.1&&l<.05&&t.v>=0;t.tank=Tt(t.tank+n*(h?-.235:t.hit===0&&!u?.026*gt(17,31,t.v)+.091*t.slide:0)),t.tank===0&&(t.empty=!0),t.boost=K(t.boost,h?1:0,1-Math.exp(-n*21));let d=t.v<-.15?-1:1,f=t.gear;t.shift<=0&&(o>Kc[f]-.8&&f<6&&f++,f>1&&o<Kc[f-1]*.82&&f--,f!==t.gear&&(t.gear=f,t.shift=.148)),t.shift=Math.max(0,t.shift-n);let g=Tt(o/Kc[f]*8150+a*260,920+a*980,8190);t.rpm=K(t.rpm,g,1-Math.exp(-n*13));let m=s.thrust*(1+.19*t.boost)*(1-.34*o/s.top)*(1-gt(s.top-12+5*t.boost,s.top+1.45+5*t.boost,o))*(t.shift>.066?.22:1),p=64e-5*t.v*o+Math.sin(t.grade)*9.81,M=(a*(d===1?m:13)-l*(t.v>.12?14.4:4.9*Tt(1-o/12)))*(1-.39*u)-p-t.v*u*.25,_=(.39+.64*(1-Math.max(a,l))+.72*u)*n;t.v+=n*M,t.v=Math.sign(t.v)*Math.max(0,ye(t.v)-_);let S=t.steer*d-If((t.side+t.yaw*s.front)/Math.max(3,o)),v=-If((t.side-t.yaw*s.rear)/Math.max(3,o)),w=gt(6,17,o),A=gt(.065,.25,ye(t.steer)),b=w*Tt(l*ye(t.axis)*1.7+A*a*gt(.5,.95,ye(t.axis))*.42),T=17.7*s.grip*(1-.46*u),C=T*(1-.085*l),I=T*(1.08-.36*b),L=C*Math.tanh(S*224/C)*s.rear/r,D=I*Math.tanh(v*251/I)*s.front/r,O=L*Math.cos(t.steer)+D-9.81*Math.sin(t.bank),N=(L*s.front*Math.cos(t.steer)-D*s.rear)/1.56,G=gt(.035,.19,ye(v))*w,V=t.v*Math.tan(t.steer)/r,q=T/Math.max(3,o)*1.28,Z=G*Math.max(0,ye(t.side)-.4);N+=-t.yaw*(.32+G*1.7)+Math.sign(t.side)*Z*.31;let it=gt(3.4,9.6,o);t.yaw=K(V,Tt(t.yaw+N*n,-q,q),it),t.side=K(t.yaw*s.rear,t.side+(O-t.v*t.yaw)*n,it),t.v+=it*(t.side*t.yaw-L*Math.sin(t.steer))*n,t.slide=G,t.slip=w*Tt(Math.max(ye(S),ye(v))/.147-.35+l*.21);let xt=t.h+.5*t.yaw*n;t.h=Un(t.h+t.yaw*n),t.x+=n*(Math.sin(xt)*t.v+Math.cos(xt)*t.side),t.z+=n*(-Math.cos(xt)*t.v+Math.sin(xt)*t.side),t.roll=K(t.roll,Tt(.003*O,-.05,.05),1-Math.exp(-n*7.9)),t.pitch=K(t.pitch,Tt(M*.0031,-.041,.028),1-Math.exp(-n*8.1)),t.spin=Tn(t.spin+t.v*n/s.radius,Math.PI*2),ll(i,t,n)}function jc(i){return{x:i.x,y:i.y,z:i.z,h:i.h,bank:i.bank,grade:i.grade,roll:i.roll,pitch:i.pitch,steer:i.steer,spin:i.spin,travel:i.travel.slice()}}function Ff(i,t,e){let n={...t,travel:t.travel.map((s,r)=>K(i.travel[r],s,e))};for(let s of["x","y","z","bank","grade","roll","pitch","steer"])n[s]=K(i[s],t[s],e);return n.h=i.h+Un(t.h-i.h)*e,n.spin=i.spin+Un(t.spin-i.spin)*e,n}function Qc(i,t,e,n,s=!1){let r=ye(t.v),o=1-Math.exp(-9*n),a=i.r.pose(t.s),l=t.h+Tt(Math.atan2(t.side,r+1),-.31,.31)*.52;!s&&e.h!==void 0&&(l=e.h+Un(l-e.h)*o);let c=5.95+.35*gt(5,45,r),u=2.14+.26*gt(15,41,r),h=Math.cos(l),d=Math.sin(l),f,g,x,m=t.y+.92;for(let y=1;y<=c+.19;y+=.2){f=t.x-d*y,g=t.z+h*y;let M=i.r.near(f,g,t.s-y);if(ye(M.l)>i.limit(M.s,Math.sign(M.l))-.31){c=Math.max(.45,y-.3);break}let _=i.ray(f,g);u=Math.max(u,(_+.32-m)*c/y+.92+c*Math.sin(t.grade))}!s&&e.boom&&(c=Math.min(c,e.boom+n*5)),f=t.x-d*c,g=t.z+h*c,x=t.y+u-c*Math.sin(t.grade),!s&&Number.isFinite(e.y)&&(x=K(e.y,x,1-Math.exp(-n*14)));let p=i.ray(f,g);return x=Math.max(p+.45,x),Object.assign(e,{x:f,y:x,z:g,boom:c,h:l,tx:t.x+d*11,ty:t.y+.64+11*Math.sin(t.grade),tz:t.z-h*11,fov:60+11*gt(6,49,r)+4*t.boost,clearance:x-p}),e}function th(i){let t=new de;return t.setAttribute("position",new fe(i.xyz,3)),t.setAttribute("data",new fe(i.attr,4)),t.setIndex(new fe(i.index,1)),t.computeVertexNormals(),t}function Of(i){let t=i.terrain.box,e=(t.z0+t.z1)*.5,n=(t.x0+t.x1)*.5,s=(t.x1-t.x0)*.582,r=s*16/9,o=new Ln(-r,r,s,-s,1,2e3);return o.position.set(n,1050,e),o.up.set(-1,0,0),o.lookAt(n,0,e),o}function Zr(i,t){i.position.set(t.x,t.y,t.z),i.lookAt(t.tx,t.ty,t.tz),i.fov!==t.fov&&(i.fov=t.fov,i.updateProjectionMatrix())}function F_(i){let{k:t,m:e}=i,n=new Ar([[.243,-.112],[e.radius-.048,-.124],[e.radius,-.092],[e.radius,.092],[e.radius-.033,.124],[.254,.121],[.249,.107]].map(([a,l])=>new mt(a,l)),24).rotateZ(-Math.PI/2),s=[new Mi(.248,.017,4,24).rotateY(Math.PI/2).translate(.117,0,0),new zn(.054,.059,.054,12).rotateZ(Math.PI/2).translate(.113,0,0)];for(let a=0;a<10;a++)s.push(new yn(.019,.226,.023).translate(.117,.138,0).rotateX(a*Math.PI/5));let r=new zn(.225,.225,.04,16).rotateZ(Math.PI/2).translate(.048,0,0),o=Ve(s);for(let{hub:a,spindle:l}of i.hubs){let c=qt(l,"Wheel at distance");ve(c,n,t.rubber,"Sidewall"),ve(c,r,t.shadow,"Brake"),ve(c,o,t.rim,"Forging"),c.scale.x=Math.sign(a.position.x),c.visible=!1}}function O_(i){let{body:t,cab:e,k:n}=i,s=qt(t,"Coachwork LOD0"),r=qt(t,"Coachwork LOD1");for(let l of t.children.slice())l.isMesh&&s.add(l);let o=new Set([n.paint,n.stripe,n.glass,n.tail,n.stop,n.head,n.day,n.trim,n.shadow]),a=new Map;for(let l of s.children)o.has(l.material)&&(a.has(l.material)||a.set(l.material,[]),a.get(l.material).push(l.geometry));for(let[l,c]of a)ve(r,Ve(c),l,"Distant "+l.name);for(let l of e.body.children)l.isMesh&&l.material===n.hide&&ve(r,l.geometry,n.hide,"Cabin silhouette");return r.visible=!1,{near:s,far:r}}function Bf(i,t){i.detail||(F_(i),i.detail=O_(i),i.root.traverse(e=>{if(!e.isMesh)return;let n=e.material,s=i.k;e.castShadow=n===s.paint||n===s.rubber||n===s.hide&&e.parent===i.cab.body,e.userData.lodOnly=e.parent===i.detail.far||e.parent.name==="Wheel at distance"})),i.player=t}function cl(i,t,e,n){let{detail:s,cab:r}=i;if(!s)return;let o=t>(e?18:25)&&!i.player;s.near.visible=!o,s.far.visible=o,r.body.visible=!o,r.steering.parent.visible=n||t<8.75,r.driverGroup.visible=!n;for(let{hub:a,spindle:l}of i.hubs){let c=t>(e?10:15)&&!i.player;l.children[0].visible=!c,l.children[1].visible=c,a.children[1].visible=!c}}function zf(i){let t=[];for(let e of i.scene.children)!e.isGroup||e.name.startsWith("Chassis")||e.name==="Night illumination"||e.traverse(n=>{if(!n.isMesh)return;let s=e.name,r=n.name;n.geometry.boundingSphere||n.geometry.computeBoundingSphere();let o=n.isInstancedMesh?n.boundingSphere:n.geometry.boundingSphere;if(!o)return;let[a,l,c]=[478,326,176];if(s==="Heightfield"&&(a=1340,l=931,c=203),s==="Pavement"&&(a=920,l=684,c=0),s==="Intertidal rock pools"&&(a=367,l=232,c=133),s==="Borgo"){let u=r.includes("street");r.includes("fitting")||r.includes("furniture")?[a,l,c]=[120,92,47]:r.includes("Ward")&&(r.includes("Shutters")||r.includes("Window surrounds")?[a,l,c]=[u?218:163,143,86]:[a,l,c]=[457,321,177])}if(s==="Festa della costa"&&([a,l,c]=[163,114,74]),(s==="Capo alto"||s==="Waterfront"||s==="Descent")&&([a,l,c]=r.includes("Scree")?[322,254,139]:r.includes("Viaduct")?[650,493,218]:[381,246,143]),n.userData.stratum){let u=n.userData.stratum;u==="canopy"&&([a,l,c]=[364,238,164]),u==="shrub"&&([a,l,c]=[139,93,74]),u==="cover"&&([a,l,c]=[78,57,0]),n.userData.farFlora&&(l*=.7)}t.push({o:n,hi:a,lo:l,cast:n.castShadow?c:0,c:o.center,r:o.radius})});i.spatial=t}function kf(i,t){if(!i.spatial)return;let e=t.position,n=i.low,s=t.isOrthographicCamera;for(let r=0;r<i.spatial.length;r++){let{o,c:a,r:l,hi:c,lo:u,cast:h}=i.spatial[r],d=Math.max(0,Math.sqrt((e.x-a.x)**2+(e.z-a.z)**2+(e.y-a.y)**2)-l);o.visible=s||d<(n?u:c),o.castShadow=h>0&&!s&&d<h*(n?.61:1)}}var eh=new jt,$r=class i{constructor(t){t=t||{},this.zNear=t.webGL===!0?-1:0,this.vertices={near:[new U,new U,new U,new U],far:[new U,new U,new U,new U]},t.projectionMatrix!==void 0&&this.setFromProjectionMatrix(t.projectionMatrix,t.maxFar||1e4)}setFromProjectionMatrix(t,e){let n=this.zNear,s=t.elements[11]===0;return eh.copy(t).invert(),this.vertices.near[0].set(1,1,n),this.vertices.near[1].set(1,-1,n),this.vertices.near[2].set(-1,-1,n),this.vertices.near[3].set(-1,1,n),this.vertices.near.forEach(function(r){r.applyMatrix4(eh)}),this.vertices.far[0].set(1,1,1),this.vertices.far[1].set(1,-1,1),this.vertices.far[2].set(-1,-1,1),this.vertices.far[3].set(-1,1,1),this.vertices.far.forEach(function(r){r.applyMatrix4(eh);let o=Math.abs(r.z);s?r.z*=Math.min(e/o,1):r.multiplyScalar(Math.min(e/o,1))}),this.vertices}split(t,e){for(;t.length>e.length;)e.push(new i);e.length=t.length;for(let n=0;n<t.length;n++){let s=e[n];if(n===0)for(let r=0;r<4;r++)s.vertices.near[r].copy(this.vertices.near[r]);else for(let r=0;r<4;r++)s.vertices.near[r].lerpVectors(this.vertices.near[r],this.vertices.far[r],t[n-1]);if(n===t.length-1)for(let r=0;r<4;r++)s.vertices.far[r].copy(this.vertices.far[r]);else for(let r=0;r<4;r++)s.vertices.far[r].lerpVectors(this.vertices.near[r],this.vertices.far[r],t[n])}}toSpace(t,e){for(let n=0;n<4;n++)e.vertices.near[n].copy(this.vertices.near[n]).applyMatrix4(t),e.vertices.far[n].copy(this.vertices.far[n]).applyMatrix4(t)}};var nh={lights_fragment_begin:`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );

vec3 geometryClearcoatNormal = vec3( 0.0 );

#ifdef USE_CLEARCOAT

	geometryClearcoatNormal = clearcoatNormal;

#endif

#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		// Iridescence F0 approximation
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif

IncidentLight directLight;

#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )

	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif

	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {

		pointLight = pointLights[ i ];

		getPointLightInfo( pointLight, geometryPosition, directLight );

		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;

		#endif

		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

	}
	#pragma unroll_loop_end

#endif

#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )

	SpotLight spotLight;
 	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;

	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif

	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {

		spotLight = spotLights[ i ];

		getSpotLightInfo( spotLight, geometryPosition, directLight );

  		// spot lights are ordered [shadows with maps, shadows without maps, maps without shadows, none]
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX

		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;

		#endif

		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

	}
	#pragma unroll_loop_end

#endif

#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct ) && defined( USE_CSM ) && defined( CSM_CASCADES )

	DirectionalLight directionalLight;
	float linearDepth = (vViewPosition.z) / (shadowFar - cameraNear);
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif

	#if defined( USE_SHADOWMAP ) && defined( CSM_FADE )
		vec2 cascade;
		float cascadeCenter;
		float closestEdge;
		float margin;
		float csmx;
		float csmy;

		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {

			directionalLight = directionalLights[ i ];
			getDirectionalLightInfo( directionalLight, directLight );

			#if ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
				// NOTE: Depth gets larger away from the camera.
				// cascade.x is closer, cascade.y is further
				cascade = CSM_cascades[ i ];
				cascadeCenter = ( cascade.x + cascade.y ) / 2.0;
				closestEdge = linearDepth < cascadeCenter ? cascade.x : cascade.y;
				margin = 0.25 * pow( closestEdge, 2.0 );
				csmx = cascade.x - margin / 2.0;
				csmy = cascade.y + margin / 2.0;
				if( linearDepth >= csmx && ( linearDepth < csmy || UNROLLED_LOOP_INDEX == CSM_CASCADES - 1 ) ) {

					float dist = min( linearDepth - csmx, csmy - linearDepth );
					float ratio = clamp( dist / margin, 0.0, 1.0 );

					vec3 prevColor = directLight.color;
					directionalLightShadow = directionalLightShadows[ i ];
					directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;

					bool shouldFadeLastCascade = UNROLLED_LOOP_INDEX == CSM_CASCADES - 1 && linearDepth > cascadeCenter;
					directLight.color = mix( prevColor, directLight.color, shouldFadeLastCascade ? ratio : 1.0 );

					ReflectedLight prevLight = reflectedLight;
					RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

					bool shouldBlend = UNROLLED_LOOP_INDEX != CSM_CASCADES - 1 || UNROLLED_LOOP_INDEX == CSM_CASCADES - 1 && linearDepth < cascadeCenter;
					float blendRatio = shouldBlend ? ratio : 1.0;

					reflectedLight.directDiffuse = mix( prevLight.directDiffuse, reflectedLight.directDiffuse, blendRatio );
					reflectedLight.directSpecular = mix( prevLight.directSpecular, reflectedLight.directSpecular, blendRatio );
					reflectedLight.indirectDiffuse = mix( prevLight.indirectDiffuse, reflectedLight.indirectDiffuse, blendRatio );
					reflectedLight.indirectSpecular = mix( prevLight.indirectSpecular, reflectedLight.indirectSpecular, blendRatio );

				}
			#endif

		}
		#pragma unroll_loop_end
	#elif defined (USE_SHADOWMAP)

		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {

			directionalLight = directionalLights[ i ];
			getDirectionalLightInfo( directionalLight, directLight );

			#if ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )

				directionalLightShadow = directionalLightShadows[ i ];
				if(linearDepth >= CSM_cascades[UNROLLED_LOOP_INDEX].x && linearDepth < CSM_cascades[UNROLLED_LOOP_INDEX].y) directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;

				if(linearDepth >= CSM_cascades[UNROLLED_LOOP_INDEX].x && (linearDepth < CSM_cascades[UNROLLED_LOOP_INDEX].y || UNROLLED_LOOP_INDEX == CSM_CASCADES - 1)) RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

			#endif

		}
		#pragma unroll_loop_end

	#elif ( NUM_DIR_LIGHT_SHADOWS > 0 )
		// note: no loop here - all CSM lights are in fact one light only
		getDirectionalLightInfo( directionalLights[0], directLight );
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

	#endif

	#if ( NUM_DIR_LIGHTS > NUM_DIR_LIGHT_SHADOWS)
		// compute the lights not casting shadows (if any)

		#pragma unroll_loop_start
		for ( int i = NUM_DIR_LIGHT_SHADOWS; i < NUM_DIR_LIGHTS; i ++ ) {

			directionalLight = directionalLights[ i ];

			getDirectionalLightInfo( directionalLight, directLight );

			RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

		}
		#pragma unroll_loop_end

	#endif

#endif


#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct ) && !defined( USE_CSM ) && !defined( CSM_CASCADES )

	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif

	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {

		directionalLight = directionalLights[ i ];

		getDirectionalLightInfo( directionalLight, directLight );

		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif

		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

	}
	#pragma unroll_loop_end

#endif

#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )

	RectAreaLight rectAreaLight;

	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {

		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

	}
	#pragma unroll_loop_end

#endif

#if defined( RE_IndirectDiffuse )

	vec3 iblIrradiance = vec3( 0.0 );

	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );

	#if defined( USE_LIGHT_PROBES )

		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );

	#endif

	#if ( NUM_HEMI_LIGHTS > 0 )

		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {

			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );

		}
		#pragma unroll_loop_end

	#endif

#endif

#if defined( RE_IndirectSpecular )

	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );

#endif
`,lights_pars_begin:`
#if defined( USE_CSM ) && defined( CSM_CASCADES )
uniform vec2 CSM_cascades[CSM_CASCADES];
uniform float cameraNear;
uniform float shadowFar;
#endif
	`+zt.lights_pars_begin};var Vf=new jt,ih=new $r({webGL:!0}),ui=new U,Jr=new rn,sh=[],rh=[],oh=new jt,Hf=new jt,B_=new U(0,1,0),hl=class{constructor(t){this.camera=t.camera,this.parent=t.parent,this.cascades=t.cascades||3,this.maxFar=t.maxFar||1e5,this.mode=t.mode||"practical",this.shadowMapSize=t.shadowMapSize||2048,this.shadowBias=t.shadowBias||1e-6,this.lightDirection=t.lightDirection||new U(1,-1,1).normalize(),this.lightIntensity=t.lightIntensity||3,this.lightNear=t.lightNear||1,this.lightFar=t.lightFar||2e3,this.lightMargin=t.lightMargin||200,this.customSplitsCallback=t.customSplitsCallback,this.fade=!1,this.mainFrustum=new $r({webGL:!0}),this.frustums=[],this.breaks=[],this.lights=[],this.shaders=new Map,this._createLights(),this.updateFrustums(),this._injectInclude()}_createLights(){for(let t=0;t<this.cascades;t++){let e=new Nr(16777215,this.lightIntensity);e.castShadow=!0,e.shadow.mapSize.width=this.shadowMapSize,e.shadow.mapSize.height=this.shadowMapSize,e.shadow.camera.near=this.lightNear,e.shadow.camera.far=this.lightFar,e.shadow.bias=this.shadowBias,this.parent.add(e),this.parent.add(e.target),this.lights.push(e)}}_initCascades(){let t=this.camera;t.updateProjectionMatrix(),this.mainFrustum.setFromProjectionMatrix(t.projectionMatrix,this.maxFar),this.mainFrustum.split(this.breaks,this.frustums)}_updateShadowBounds(){let t=this.frustums;for(let e=0;e<t.length;e++){let s=this.lights[e].shadow.camera,r=this.frustums[e],o=r.vertices.near,a=r.vertices.far,l=a[0],c;l.distanceTo(a[2])>l.distanceTo(o[2])?c=a[2]:c=o[2];let u=l.distanceTo(c);if(this.fade){let h=this.camera,d=Math.max(h.far,this.maxFar),f=r.vertices.far[0].z/(d-h.near),g=.25*Math.pow(f,2)*(d-h.near);u+=g}s.left=-u/2,s.right=u/2,s.top=u/2,s.bottom=-u/2,s.updateProjectionMatrix()}}_getBreaks(){let t=this.camera,e=Math.min(t.far,this.maxFar);switch(this.breaks.length=0,this.mode){case"uniform":n(this.cascades,t.near,e,this.breaks);break;case"logarithmic":s(this.cascades,t.near,e,this.breaks);break;case"practical":r(this.cascades,t.near,e,.5,this.breaks);break;case"custom":this.customSplitsCallback===void 0&&console.error("CSM: Custom split scheme callback not defined."),this.customSplitsCallback(this.cascades,t.near,e,this.breaks);break}function n(o,a,l,c){for(let u=1;u<o;u++)c.push((a+(l-a)*u/o)/l);c.push(1)}function s(o,a,l,c){for(let u=1;u<o;u++)c.push(a*(l/a)**(u/o)/l);c.push(1)}function r(o,a,l,c,u){sh.length=0,rh.length=0,s(o,a,l,rh),n(o,a,l,sh);for(let h=1;h<o;h++)u.push(Ec.lerp(sh[h-1],rh[h-1],c));u.push(1)}}update(){let t=this.camera,e=this.frustums;oh.lookAt(new U,this.lightDirection,B_),Hf.copy(oh).invert();for(let n=0;n<e.length;n++){let s=this.lights[n],r=s.shadow.camera,o=(r.right-r.left)/this.shadowMapSize,a=(r.top-r.bottom)/this.shadowMapSize;Vf.multiplyMatrices(Hf,t.matrixWorld),e[n].toSpace(Vf,ih);let l=ih.vertices.near,c=ih.vertices.far;Jr.makeEmpty();for(let u=0;u<4;u++)Jr.expandByPoint(l[u]),Jr.expandByPoint(c[u]);Jr.getCenter(ui),ui.z=Jr.max.z+this.lightMargin,ui.x=Math.floor(ui.x/o)*o,ui.y=Math.floor(ui.y/a)*a,ui.applyMatrix4(oh),s.position.copy(ui),s.target.position.copy(ui),s.target.position.x+=this.lightDirection.x,s.target.position.y+=this.lightDirection.y,s.target.position.z+=this.lightDirection.z}}_injectInclude(){zt.lights_fragment_begin=nh.lights_fragment_begin,zt.lights_pars_begin=nh.lights_pars_begin}setupMaterial(t){t.defines=t.defines||{},t.defines.USE_CSM=1,t.defines.CSM_CASCADES=this.cascades,this.fade&&(t.defines.CSM_FADE="");let e=[],n=this,s=this.shaders;t.onBeforeCompile=function(r){let o=Math.min(n.camera.far,n.maxFar);n._getExtendedBreaks(e),r.uniforms.CSM_cascades={value:e},r.uniforms.cameraNear={value:n.camera.near},r.uniforms.shadowFar={value:o},s.set(t,r)},s.set(t,null)}_updateUniforms(){let t=Math.min(this.camera.far,this.maxFar);this.shaders.forEach(function(n,s){if(n!==null){let r=n.uniforms;this._getExtendedBreaks(r.CSM_cascades.value),r.cameraNear.value=this.camera.near,r.shadowFar.value=t}!this.fade&&"CSM_FADE"in s.defines?(delete s.defines.CSM_FADE,s.needsUpdate=!0):this.fade&&!("CSM_FADE"in s.defines)&&(s.defines.CSM_FADE="",s.needsUpdate=!0)},this)}_getExtendedBreaks(t){for(;t.length<this.breaks.length;)t.push(new mt);t.length=this.breaks.length;for(let e=0;e<this.cascades;e++){let n=this.breaks[e],s=this.breaks[e-1]||0;t[e].x=s,t[e].y=n}}updateFrustums(){this._getBreaks(),this._initCascades(),this._updateShadowBounds(),this._updateUniforms()}remove(){for(let t=0;t<this.lights.length;t++)this.parent.remove(this.lights[t].target),this.parent.remove(this.lights[t])}dispose(){let t=this.shaders;t.forEach(function(e,n){delete n.onBeforeCompile,delete n.defines.USE_CSM,delete n.defines.CSM_CASCADES,delete n.defines.CSM_FADE,e!==null&&(delete e.uniforms.CSM_cascades,delete e.uniforms.cameraNear,delete e.uniforms.shadowFar),n.needsUpdate=!0}),t.clear()}};var ul=class extends Rr{constructor(t){super(t),this.type=qe}parse(t){let o=function(A,b){switch(A){case 1:throw new Error("THREE.HDRLoader: Read Error: "+(b||""));case 2:throw new Error("THREE.HDRLoader: Write Error: "+(b||""));case 3:throw new Error("THREE.HDRLoader: Bad File Format: "+(b||""));default:case 4:throw new Error("THREE.HDRLoader: Memory Error: "+(b||""))}},h=function(A,b,T){b=b||1024;let I=A.pos,L=-1,D=0,O="",N=String.fromCharCode.apply(null,new Uint16Array(A.subarray(I,I+128)));for(;0>(L=N.indexOf(`
`))&&D<b&&I<A.byteLength;)O+=N,D+=N.length,I+=128,N+=String.fromCharCode.apply(null,new Uint16Array(A.subarray(I,I+128)));return-1<L?(T!==!1&&(A.pos+=D+L+1),O+N.slice(0,L)):!1},d=function(A){let b=/^#\?(\S+)/,T=/^\s*GAMMA\s*=\s*(\d+(\.\d+)?)\s*$/,C=/^\s*EXPOSURE\s*=\s*(\d+(\.\d+)?)\s*$/,I=/^\s*FORMAT=(\S+)\s*$/,L=/^\s*\-Y\s+(\d+)\s+\+X\s+(\d+)\s*$/,D={valid:0,string:"",comments:"",programtype:"RGBE",format:"",gamma:1,exposure:1,width:0,height:0},O,N;for((A.pos>=A.byteLength||!(O=h(A)))&&o(1,"no header found"),(N=O.match(b))||o(3,"bad initial token"),D.valid|=1,D.programtype=N[1],D.string+=O+`
`;O=h(A),O!==!1;){if(D.string+=O+`
`,O.charAt(0)==="#"){D.comments+=O+`
`;continue}if((N=O.match(T))&&(D.gamma=parseFloat(N[1])),(N=O.match(C))&&(D.exposure=parseFloat(N[1])),(N=O.match(I))&&(D.valid|=2,D.format=N[1]),(N=O.match(L))&&(D.valid|=4,D.height=parseInt(N[1],10),D.width=parseInt(N[2],10)),D.valid&2&&D.valid&4)break}return D.valid&2||o(3,"missing format specifier"),D.valid&4||o(3,"missing image size specifier"),D},f=function(A,b,T){let C=b;if(C<8||C>32767||A[0]!==2||A[1]!==2||A[2]&128)return new Uint8Array(A);C!==(A[2]<<8|A[3])&&o(3,"wrong scanline width");let I=new Uint8Array(4*b*T);I.length||o(4,"unable to allocate buffer space");let L=0,D=0,O=4*C,N=new Uint8Array(4),G=new Uint8Array(O),V=T;for(;V>0&&D<A.byteLength;){D+4>A.byteLength&&o(1),N[0]=A[D++],N[1]=A[D++],N[2]=A[D++],N[3]=A[D++],(N[0]!=2||N[1]!=2||(N[2]<<8|N[3])!=C)&&o(3,"bad rgbe scanline format");let q=0,Z;for(;q<O&&D<A.byteLength;){Z=A[D++];let xt=Z>128;if(xt&&(Z-=128),(Z===0||q+Z>O)&&o(3,"bad scanline data"),xt){let Bt=A[D++];for(let ee=0;ee<Z;ee++)G[q++]=Bt}else G.set(A.subarray(D,D+Z),q),q+=Z,D+=Z}let it=C;for(let xt=0;xt<it;xt++){let Bt=0;I[L]=G[xt+Bt],Bt+=C,I[L+1]=G[xt+Bt],Bt+=C,I[L+2]=G[xt+Bt],Bt+=C,I[L+3]=G[xt+Bt],L+=4}V--}return I},g=function(A,b,T,C){let I=A[b+3],L=Math.pow(2,I-128)/255;T[C+0]=A[b+0]*L,T[C+1]=A[b+1]*L,T[C+2]=A[b+2]*L,T[C+3]=1},x=function(A,b,T,C){let I=A[b+3],L=Math.pow(2,I-128)/255;T[C+0]=Bn.toHalfFloat(Math.min(A[b+0]*L,65504)),T[C+1]=Bn.toHalfFloat(Math.min(A[b+1]*L,65504)),T[C+2]=Bn.toHalfFloat(Math.min(A[b+2]*L,65504)),T[C+3]=Bn.toHalfFloat(1)},m=new Uint8Array(t);m.pos=0;let p=d(m),y=p.width,M=p.height,_=f(m.subarray(m.pos),y,M),S,v,w;switch(this.type){case je:w=_.length/4;let A=new Float32Array(w*4);for(let T=0;T<w;T++)g(_,T*4,A,T*4);S=A,v=je;break;case qe:w=_.length/4;let b=new Uint16Array(w*4);for(let T=0;T<w;T++)x(_,T*4,b,T*4);S=b,v=qe;break;default:throw new Error("THREE.HDRLoader: Unsupported type: "+this.type)}return{width:y,height:M,data:S,header:p.string,gamma:p.gamma,exposure:p.exposure,type:v}}setDataType(t){return this.type=t,this}load(t,e,n,s){function r(o,a){switch(o.type){case je:case qe:o.colorSpace=si,o.minFilter=we,o.magFilter=we,o.generateMipmaps=!1,o.flipY=!0;break}e&&e(o,a)}return super.load(t,r,n,s)}};var ah=["Foliage008","DuneGrass","Spray","Needles"],z_=["hide","rubber","alloy","road","beach","limestone","stone","curb","planks","palm","soil","pine","roof","stucco","cobble","facade","loam",...ah];async function Gf(i,t,e=z_){let n=new Ir,s=new ul,r={},o=[],a=Math.min(16,i.capabilities.getMaxAnisotropy()),l=e.length*3+e.filter(f=>ah.includes(f)).length+2,c=0;async function u(f){let g=await Promise.all((ah.includes(f)?["c","n","a","o"]:["c","n","a"]).map(async y=>{let M=f==="loam"&&y==="c"?"assets/maps/loam-ca.png":"assets/maps/"+f+"-"+y+".jpg",_=await n.loadAsync(M);return _.name=M,_.anisotropy=a,_.wrapS=_.wrapT=Bi,y==="c"&&(_.colorSpace=Pe),t(++c/l,M),_})),[x,m,p]=g;r[f]={map:x,normalMap:m,roughnessMap:p,aoMap:p},g[3]&&(r[f].alphaMap=g[3])}async function h(f,g){let x=await s.loadAsync("assets/sky/"+f+".hdr");x.name=f,x.mapping=Cs,x.wrapS=Bi;let m=x.image.data,p=Bn.toHalfFloat(g?3:12);for(let y=0;y<m.length;y++)m[y]>p&&(m[y]=p);o[g]=x,t(++c/l,f)}await Promise.all([...e.map(u),h("cape_hill",0),h("moonlit_golf",1)]);function d(f,g,x=16777215,m=1,p=0,y=.7,M={}){if(!r[g])throw new Error("Missing scanned set "+g);let _=M.clearcoat!==void 0?Gi:Es,S=Os(f,new _({...r[g],color:x,roughness:m,metalness:p,normalScale:new mt(y,y),aoMapIntensity:.76,...M}));return S.userData.source=g,S}return{sets:r,env:o,pbr:d,anisotropy:a}}function Wf(i,t){let e=new Te(new Hi(1600,60,30),new ge({uniforms:t,side:De,depthWrite:!1,vertexShader:`
    varying vec3 vRay;
    void main(){
      vRay=position;
      vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      gl_Position=clip.xyww;
    }`,fragmentShader:`
    varying vec3 vRay;
    uniform vec3 sun;
    uniform float night,azimuth;
    uniform sampler2D panorama;
    float hash(vec2 p){
      vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    void main(){
      vec3 d=normalize(vRay);
      float h=max(0.,d.y);
      float l=max(.0,dot(d,sun));
      float angle=atan(d.z,d.x)+azimuth;
      vec2 st=vec2(angle*.15915494+.5,asin(clamp(h,-1.,1.))*.31831+.5);
      vec3 hdr=texture2D(panorama,st).rgb;
      vec3 horizon=mix(vec3(.468,.619,.834),vec3(2.01,.893,.376),pow(l,4.));
      vec3 sky=mix(horizon,vec3(.059,.235,.58),smoothstep(.0,.56,pow(h,.72)));
      sky=mix(sky,clamp(hdr*1.75,vec3(.04,.085,.13),vec3(1.2)),.32*smoothstep(.082,.25,h));
      sky+=vec3(1.,.52,.185)*(pow(l,27.)*.62+pow(l,280.)*.72+pow(l,3200.)*2.1);
      sky+=vec3(20.,14.,8.)*smoothstep(.999932,.99995,l);
      if(night>.5){
        sky=mix(vec3(.017,.032,.071),vec3(.001,.003,.013),smoothstep(.0,.62,h));
        sky+=min(hdr*.095,vec3(.009,.016,.029))*smoothstep(.065,.21,h);
        vec2 uv=vec2(st.x,st.y*.5)*vec2(1400.,1250.);
        float star=hash(floor(uv));
        sky+=vec3(.8,.92,1.)*step(.983,star)*pow(star,42.)*(1.-smoothstep(.0,.235,length(fract(uv)-.5)))*smoothstep(.02,.52,h);
        sky+=vec3(.16,.27,.5)*(pow(l,23.)*.24+pow(l,235.)*.75+pow(l,1170.)*.53);
        sky+=vec3(4.,5.,7.)*smoothstep(.99981,.99984,l);
      }
      gl_FragColor=vec4(sky,1.);
    }`}));return e.frustumCulled=!1,e.renderOrder=100,e}var k_=`
varying vec2 uv1p;
void main(){uv1p=uv;gl_Position=vec4(position.xy,0.,1.);}
`,ch=`
varying vec2 uv1p;
uniform sampler2D colors,zBuffer,scatter;
uniform mat4 unproject;
uniform vec2 pixel;
uniform float speed,inCab,low,night;
uniform vec3 source;
uniform vec2 glowStep;
vec3 viewAt(vec2 t){
  float z=texture2D(zBuffer,t).x;
  vec4 p=unproject*vec4(t*2.-1.,z*2.-1.,1.);
  return p.xyz/p.w;
}
`,V_=ch+`
void main(){
  vec2 st=uv1p;
  vec3 p=viewAt(st);
  vec3 dx=dFdx(p),dy=dFdy(p),N=normalize(cross(dx,dy));
  float occ=0.;
  if(p.z> -95.&&length(dx)<.8&&length(dy)<.8){
    float radius=mix(.34,1.68,smoothstep(1.,18.,-p.z));
    float spread=clamp(.82*radius/(-p.z),pixel.y*3.,.18);
    float phi=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec2 dir=vec2(cos(phi),sin(phi));
    float steps=low>.5?5.:11.;
    for(int i=0;i<11;i++){
      if(float(i)>=steps)break;
      vec2 q=st+dir*spread*(float(i)+.6)/steps*vec2(pixel.x/pixel.y,1.);
      vec3 v=viewAt(q)-p;
      float len=length(v);
      occ+=max(0.,dot(N,v)-.013-.045*len)/max(.001,len)*(1.-smoothstep(.1*radius,1.4*radius,len));
      dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
    }
    occ=clamp(1.97*occ/steps,0.,.58);
  }
  vec3 c=texture2D(colors,st).rgb;
  float lum=max(c.r,max(c.b,c.g));
  gl_FragColor=vec4(min(vec3(4.),c)*smoothstep(mix(.91,.56,night),2.1,lum),occ);
}`,H_=ch+`
void main(){
  vec2 v=glowStep;
  vec4 c=texture2D(scatter,uv1p);
  vec4 n=texture2D(scatter,uv1p+v*1.35)+texture2D(scatter,uv1p-v*1.35);
  vec3 b=c.rgb*.228+n.rgb*.277;
  b+=.109*(texture2D(scatter,uv1p+v*3.33).rgb+texture2D(scatter,uv1p-v*3.33).rgb);
  gl_FragColor=vec4(b,c.a*.50+n.a*.25);
}`,G_=ch+`
void main(){
  vec2 v=uv1p-.5;
  float dist=-viewAt(uv1p).z;
  vec3 color=texture2D(colors,uv1p).rgb;
  float mask=smoothstep(mix(8.8,2.4,inCab),mix(14.,6.,inCab),dist);
  float blur=speed*mask*smoothstep(.12,.68,length(v));
  if(blur>.01&&low<.5){
    vec2 dir=v*.018*blur;
    vec3 sum=color;
    for(int i=1;i<=4;i++)sum+=texture2D(colors,uv1p-dir*float(i)*.25).rgb;
    color=sum*.20;
  }
  vec4 bloom=texture2D(scatter,uv1p);
  color=color*(1.-bloom.a)+bloom.rgb*mix(.116,.22,night);
  if(source.z>.0){
    vec2 a=source.xy-.5,scale=vec2(pixel.y/pixel.x,1.);
    float openSun=step(.999962,texture2D(zBuffer,source.xy).x);
    float lum=openSun*smoothstep(.62,.24,length(a))*(1.-night*.8);
    float d=length((v-a)*scale);
    vec3 flare=vec3(1.,.55,.21)*(.021/(.18+d)+.12*exp(-d*7.));
    flare+=vec3(.011,.026,.031)*(1.-smoothstep(.035,.048,length((v+.56*a)*scale)));
    flare+=vec3(.047,.021,.009)*(1.-smoothstep(.011,.016,length((v+.87*a)*scale)));
    color+=flare*lum;
  }
  color*=1.-.36*dot(v,v);
  color*=mix(vec3(1.,.997,.995),vec3(.91,.99,1.17),night);
  gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,lh=class{constructor(t,e,n){this.gpu=t;let s=()=>new Ke(1,1,{type:qe,depthBuffer:!1});this.beauty=new Ke(1,1,{type:qe,samples:4,depthTexture:new Vi(1,1,Vn)}),this.a=s(),this.b=s(),this.draws=[0,0,0],this.vars={colors:{value:this.beauty.texture},zBuffer:{value:this.beauty.depthTexture},scatter:{value:null},unproject:{value:e.projectionMatrixInverse},pixel:{value:new mt},source:{value:ie(0,0,-1)},night:n.night,glowStep:{value:new mt},speed:{value:0},inCab:{value:0},low:{value:0}},this.passes=[V_,H_,G_].map((r,o)=>new ge({name:["SSAO","Diffuse glow","Filmic resolve"][o],uniforms:this.vars,vertexShader:k_,fragmentShader:r,depthTest:!1,depthWrite:!1,toneMapped:o===2})),this.quad=new Te(new bn(2,2),this.passes[0]),this.quad.frustumCulled=!1,this.camera=new Ln(-1,1,1,-1,0,1)}size(t,e,n){this.vars.low.value=n?1:0,this.beauty.samples=n?2:4,this.beauty.setSize(t,e);let s=n?3:2;this.a.setSize(Math.ceil(t/s),Math.ceil(e/s)),this.b.setSize(this.a.width,this.a.height),this.vars.pixel.value.set(1/t,1/e)}draw(t,e,n,s,r){let o=this.gpu,a=this.vars;o.setRenderTarget(this.beauty),o.render(t,e),a.unproject.value=e.projectionMatrixInverse;let l=a.source.value;l.copy(n).multiplyScalar(100).add(e.position).project(e),l.set(l.x*.5+.5,l.y*.5+.5,e.isPerspectiveCamera&&l.z<1&&l.x*l.x<1&&l.y*l.y<1?1:-1),a.speed.value=s,a.inCab.value=r?1:0;let c=(u,h,d,f=0,g=0)=>{a.scatter.value=h?.texture||null,a.glowStep.value.set(f,g),this.draws[u]++,this.quad.material=this.passes[u],o.setRenderTarget(d),o.render(this.quad,this.camera)};c(0,null,this.a),c(1,this.a,this.b,1.6/this.a.width,0),c(1,this.b,this.a,0,1.6/this.a.height),c(2,this.a,null)}},fl=class{constructor(t,e,n){this.gpu=t,this.lib=e,this.w=n,this.scene=new xr,this.camera=new ze(62,16/9,.065,2600),this.gpu.shadowMap.enabled=!0,this.gpu.shadowMap.type=oa,this.gpu.toneMapping=pa,this.gpu.outputColorSpace=Pe,this.gpu.info.autoReset=!1,this.u={sun:{value:ie(0,1,0)},time:{value:0},night:{value:0},azimuth:{value:0},panorama:{value:null}},this.sky=Wf(e,this.u),this.fill=new Pr,this.scene.add(this.sky,this.fill),this.scene.fog=new gr(10664653,.0025),this.screen=new lh(t,this.camera,this.u),this.quality(!1),this.timeOfDay(!1)}install(t=this.scene){t.traverse(e=>{let n=e.material;if(!n||!n.isMeshStandardMaterial||this.registered.has(n))return;this.registered.add(n);let s=n._applicationShader??n.onBeforeCompile;n._applicationShader=s,this.csm.setupMaterial(n);let r=n.onBeforeCompile;n.onBeforeCompile=function(o,a){s.call(this,o,a),r.call(this,o,a)},n.needsUpdate=!0})}quality(t){if(!(this.csm&&this.low===t)){this.csm&&(this.csm.lights.forEach(e=>e.shadow.dispose()),this.csm.remove(),this.csm.dispose()),this.low=t,this.registered=new Set,this.csm=new hl({camera:this.camera,parent:this.scene,maxFar:t?130:250,mode:"custom",cascades:t?2:3,customSplitsCallback:(e,n,s,r)=>r.push(...e===2?[28/s,1]:[20/s,80/s,1]),shadowMapSize:t?1024:2048,lightDirection:this.u.sun.value.clone().negate(),shadowBias:-12e-5,lightMargin:120,lightNear:.5,lightFar:600}),this.csm.fade=!0;for(let[e,n]of this.csm.lights.entries())n.shadow.normalBias=[.018,.048,.12][e],n.shadow.bias=[-4e-5,-9e-5,-22e-5][e];this.install(),this.size(innerWidth,innerHeight),this.night!==void 0&&this.timeOfDay(this.night)}}size(t,e){this.width=t,this.height=e,this.camera.aspect=t/e,this.camera.updateProjectionMatrix(),this.csm.updateFrustums();let n=Math.min(devicePixelRatio,Math.max(1,1920/t))*(this.low?.68:1),s=Math.round(t*n),r=Math.round(e*n);this.gpu.setSize(s,r,!1),this.screen.size(s,r,this.low)}timeOfDay(t){this.night=t;let{u:e,scene:n,fill:s}=this;e.night.value=t?1:0;let r=e.sun.value.set(...t?[-.54,.285,-.84]:[-.355,.166,-.927]).normalize();this.csm.lightDirection.copy(r).negate(),e.panorama.value=this.lib.env[+t],e.azimuth.value=(t?.05395:.10132)*Math.PI*2-Math.atan2(r.z,r.x),n.environment=e.panorama.value,n.environmentRotation.y=e.azimuth.value,n.environmentIntensity=t?.99:1.12,s.color.set(t?9091836:12638970),s.groundColor.set(t?3687793:16171166),s.intensity=t?.195:.83;for(let o of this.csm.lights)o.color.set(t?11258623:16761986),o.intensity=t?.49:4.65;n.fog.color.set(t?2439257:14867147),n.fog.density=t?.004:.00255,this.gpu.toneMappingExposure=t?1.12:1.03}render(t,e=0,n=!1,s=this.camera){this.gpu.info.reset(),kf(this,s),this.u.time.value=t,s.updateMatrixWorld(),s===this.camera&&(this.fov!==s.fov&&(this.csm.updateFrustums(),this.fov=s.fov),this.csm.update()),this.screen.draw(this.scene,s,this.u.sun.value,e,n)}};function hh(i){let t=i.map(([e,n],s)=>{let r=i[s-1],o=i[s+1],a=r?(n-r[1])/(e-r[0]):0,l=o?(o[1]-n)/(o[0]-e):0;return r?o?a*l>0?2*a*l/(a+l):0:a:l});return e=>{let n=0;for(;n<i.length-2&&i[n+1][0]<e;)n++;let[s,r]=i[n],[o,a]=i[n+1],l=Tt((e-s)/(o-s));return K(r,a,gt(0,1,l))+(o-s)*l*(1-l)*((1-l)*t[n]-l*t[n+1])}}var tn=Math.PI,W_=[-1,1],Ie=.424;function X_(i,t){let e=-i.length/2+.178,n=i.length/2-.142,s=-i.front,r=i.rear,o=hh(t?[[e,.76],[s,.897],[-.88,.879],[.02,.891],[r,.959],[n,.977]]:[[e,.642],[s,.843],[-.8,.83],[0,.826],[r,.939],[1.84,.911],[n,.864]]),a=hh(t?[[e,.747],[s,.813],[-.97,.854],[0,.863],[r,.939],[n,.953]]:[[e,.586],[s,.733],[-.84,.802],[-.22,.82],[.65,.859],[1.69,.89],[n,.866]]),l=hh([[e,t?.838:.824],[e+.049,.897],[e+.185,.945],[s,.988],[-.75,.942],[0,.922],[r,1.002],[n-.155,.961],[n-.038,.924],[n,t?.869:.882]]),c=M=>Math.max(Math.exp(-((M-s)**2)/.193),Math.exp(-((M-r)**2)/.198)),u=M=>Math.min(Math.abs(M-s),Math.abs(M-r)),h=(M,_)=>{let S=Tt((_-.145)/(o(M)-.145));return l(M)-.049*(1-S)**2-.018*Math.sin(S*tn*1.97)**2*(1-.81*c(M))+.007*Math.sin(S*tn)},d=(M,_)=>{let S=a(M),v=o(M),w=K(S,v,gt(.61,.955,_));return w+=Math.sin(_*3.11)*.014-.017*gt(.954,1,_),t?w+=.014*gt(.54,.6,_)*gt(.72,.62,_):w+=.016*gt(.24,.42,_)*(1-gt(.42,.55,_))*gt(e,e+.31,M)*gt(-.61,-1,M),w};return{m:i,rs:t,front:e,back:n,F:s,R:r,sill:o,deck:a,width:l,flare:c,wheel:u,contour:h,hood:d,edge:(M,_,S)=>{let v=l(M)*_,w=-.178*gt(e+.58,e,M)*(1-_**5),A=.142*gt(n-.43,n,M)*(1-_**5);return[S*v,d(M,_),M+w+A,_*S,M]},roof:t?1.445:1.289,glassFront:t?-.997:-.897,glassRear:t?1.87:1.69,topFront:t?-.416:-.194,topRear:t?1.412:.731}}function q_(i,t,e,n){let{front:s,back:r,F:o,R:a,sill:l,contour:c,width:u,rs:h,flare:d}=t;function f(_,S,v=0){return[n*(c(_,S)+v),S,_,_,S]}function g(_,S,v,w=null){let A=w!==null,b=I=>A?w-Ie*Math.cos(I*tn):K(_,S,I),T=I=>A?.348+Ie*Math.sin(I*tn):.147,C=(I,L,D,O=0)=>i.patch(e.paint,v,D,(N,G)=>{let V=b(N),q=l(V)-.0165,Z=K(I,L,G),it=K(T(N),q,Z);return f(V,it,O*Z*(1-Z))},n>0);C(0,.6,5),C(.6,1,6)}g(s,o-Ie,9),g(o-Ie,o+Ie,42,o),g(o+Ie,-.783,6),g(-.778,.735,26),g(.74,a-Ie,6),g(a-Ie,a+Ie,42,a),g(a+Ie,r,10);for(let _ of[-.781,.737])i.tube(e.seam,Array.from({length:12},(S,v)=>f(_,K(.168,l(_)-.01,v/11),-.001)),.0043,5,12);for(let _ of[o,a]){let S=(v,w,A)=>{let b=v*tn,T=_-w*Math.cos(b),C=.348+w*Math.sin(b);return f(T,C,A)};i.patch(e.paint,44,5,(v,w)=>S(v,Ie+.023*w,.005*(1-w)+.005*Math.sin(w*tn)),n>0),i.patch(e.shadow,44,3,(v,w)=>S(v,Ie,-w*.59),n<0),i.patch(e.shadow,44,2,(v,w)=>S(v,Ie*(1-w),-.589),n>0);for(let v of[-1,1]){let w=_+v*Ie;i.patch(e.shadow,3,3,(A,b)=>f(w,K(.147,.35,b),-.58*A),n*v<0),i.tube(e.paint,[f(w,.149),f(w,.246),f(w,.35)],.006,7,6)}}i.patch(e.trim,24,5,(_,S)=>{let v=K(o+Ie+.012,a-Ie-.012,_);return f(v,.115+.094*S,.018+.023*Math.cos(S*2.75)+.021*(2*_-1)**2)},n>0),i.patch(e.accent,18,1,(_,S)=>{let v=K(o+Ie+.03,a-Ie-.03,_);return f(v,.126+S*.013,.047+.024*(2*_-1)**2)},n>0),i.patch(e.paint,30,3,(_,S)=>{let v=K(o+Ie+.02,a-Ie-.02,_);return f(v,.204+.063*_**2+.045*S,.003+.016*Math.sin(tn*S)*Math.sin(tn*_))},n>0);let x=(_,S)=>{let v=K(.34+.251*S,.79-.031*S,_),w=.273+.374*S+.097*(1-_);return f(v,w,.006)};if(!h){i.patch(e.shadow,12,7,x,n>0);for(let _=0;_<3;_++){let S=.16+_*.25;i.tube(e.trim,[x(.05,S),x(.53,S),x(.99,S)],.009)}i.tube(e.paint,[x(.97,0),x(.97,.46),x(.97,1)],.019)}let[m,p,y]=f(.46,l(.46)-.114,.011);i.box(e.trim,m,p,y,.023,.036,.173,.011),i.box(e.chrome,m+n*.011,p+.003,y,.012,.013,.137,.005);let M=(_,S)=>{let v=K(-.72,.668,_);return f(v,.292+.195*_+S*K(.068,.007,_),.003)};h&&i.patch(e.accent,24,2,M,n>0)}function Y_(i,t,e,n){let{roof:s,topFront:r,topRear:o,glassFront:a,glassRear:l,rs:c,hood:u,sill:h,width:d}=t,f=(_,S)=>{let v=K(r+.092*_*_,o-.116*_*_,S);return[n*_*(.637+.036*Math.sin(tn*S)+(c?.025:0)),s-.048*_*_+.027*Math.sin(tn*S),v,_,S]},g=(_,S,v=!1)=>{let A=(v?l:a)+(v?-.136:.154)*_*_,b=f(_,v?1:0),T=_*(c?.805:.789);return[K(n*T,b[0],S),K(u(A,T/d(A))+.005,b[1],S)+.018*Math.sin(tn*S),K(A,b[2],S)+(v?1:-1)*.026*Math.sin(tn*S),_,S]};i.patch(e.paint,18,14,(_,S)=>f(S,_),n<0);for(let _ of[0,1]){let S=(w,A)=>g(w,A,_);i.patch(e.glass,20,9,S,_?n<0:n>0);for(let w of[0,1])i.tube(e.seam,Array.from({length:11},(A,b)=>S(b/10,w)),w?.014:.023,7,18);let v=Array.from({length:9},(w,A)=>S(1,A/8));for(let w of[v[0],v.at(-1)])i.ball(e.paint,w[0]+n*.008,w[1],w[2],_?.053:.042,_?.04:.033,_?.062:.047);i.ball(e.trim,v[0][0],v[0][1]-.015,v[0][2],.055,.041,.073),i.tube(e.trim,v,_?.052:.035,9,12),i.tube(e.paint,v.map(([w,A,b])=>[w+n*.012,A+.008,b]),_?.042:.03,9,12)}let x=(_,S)=>{let v=g(1,S),w=g(1,S,!0),A=f(1,_),b=K(v[2],w[2],_),T=K(v[1],w[1],_);return T+=Math.sin(tn*_)*(.021*S-.007*(1-S)),[K(v[0],w[0],_)+n*Math.sin(tn*_)*(.032+.009*(1-S)),T,b,_,S]};for(let[_,S,v]of[[0,.634,e.glass],[.634,.683,e.trim],[.683,c?.87:.84,e.glass],[c?.87:.84,1,e.paint]])i.patch(v,10,7,(w,A)=>x(K(_,S,w),A),n>0);for(let _ of[0,1])i.tube(e.trim,Array.from({length:21},(S,v)=>x(v/20,_)),.024,7,24);i.patch(e.paint,32,6,(_,S)=>{let v=x(_,0),w=v[2];return[K(v[0],d(w)*n*.967,S),K(v[1],u(w,.967),S)-.002*Math.sin(S*tn),w,w,S]},n>0),i.tube(e.chrome,Array.from({length:15},(_,S)=>{let[v,w,A]=x(S/14,0);return[v+n*.016,w,A]}),.006,6,22);let m=x(.119,.1),p=n*1.018,y=m[1]+.077,M=m[2]-.021;i.beam(e.trim,m,[p,y,M],.032,.022),i.ball(e.trim,p,y,M,.123,.063,.085),i.ball(e.paint,p,y+.021,M-.013,.124,.055,.076),i.ball(e.mirror,p,y,M+.074,.103,.043,.014,28),c||i.patch(e.paint,16,6,(_,S)=>{let v=x(.831+.169*S,1-_),w=K(.718,.91,S),A=K(o-.11,l+.07,_),b=[n*w*d(A),u(A,w)+.006,A];return[K(v[0],b[0],S),K(v[1],b[1],S),K(v[2],b[2],S)]},n<0)}function Z_(i,t,e,n){let{front:s,back:r,edge:o,glassFront:a,glassRear:l}=t;for(let[u,h,d]of[[s,a,23],[a,l,34],[l,r,10]])for(let[f,g,x]of[[0,.664,12],[.664,.936,9],[.936,1,5]])u===a&&f===0||(u===a&&f===.664?(i.patch(e.hide,d,4,(m,p)=>o(K(u,h,m),K(f,.824,p),n),n<0),i.patch(e.paint,d,6,(m,p)=>o(K(u,h,m),K(.824,g,p),n),n<0)):i.patch(e.paint,d,x,(m,p)=>o(K(u,h,m),K(f,g,p),n),n<0));let c=(u,h,d)=>i.tube(e.seam,Array.from({length:21},(f,g)=>o(K(h,d,g/20),u,n)),.0037,5,24);c(.664,s+.026,a+.136),c(.713,l-.11,r-.03),i.tube(e.seam,Array.from({length:12},(u,h)=>o(s+.02,h*.061,n)),.004);for(let[u,h]of[[s+.03,a+.07],[l-.14,r-.013]])for(let[d,f,g]of[[.047,.132,e.stripe],[.143,.159,e.accent]])i.patch(g,27,2,(x,m)=>{let p=o(K(u,h,x),K(d,f,m),n);return p[1]+=.0019,p},n<0);if(!t.rs){let u=(h,d)=>{let f=o(K(-1.514+.065*d,-1.032-.019*d,h),K(.492,.616,d),n);return f[1]+=.0024,f};i.patch(e.trim,13,4,u,n<0);for(let h=0;h<5;h++)i.beam(e.rim,u(.16+.158*h,.09),u(.16+.158*h,.91),.006)}}function Xf(i,t,e,n){let s=new ae,r=X_(t,!!n);for(let o of W_)q_(s,r,e,o),Z_(s,r,e,o),Y_(s,r,e,o);return s.box(e.shadow,0,.376,.31,1.458,.104,1.995,.04),s.box(e.hide,0,.712,1.178,1.433,.247,1.08,.068),s.box(e.hide,0,r.roof-.048,r.rs?.418:.282,1.227,.036,r.rs?1.46:.732,.016),s.box(e.shadow,0,.205,0,1.53,.115,1.775,.03),s.box(e.shadow,0,.27,0,.916,.219,t.length-.32,.037),s.build(i,"Body and glazing"),r}var mn=Math.PI;function $_(i,t,e,n,s){let{front:r,back:o,rs:a,edge:l,contour:c,hood:u}=t,h=n?o:r,d=n?1:-1,f=.143;function g(y,M,_=0){let S=l(h,y,s),v=S[1],w=Tt((M-f)/(v-f)),A=S[2]+d*(.021*Math.sin(w*mn)-.005*(1-w))*(1-y*y),b=K(c(h,M),Math.abs(S[0])/Math.max(1e-4,y),gt(.8,1,w));return[y*s*b,M,A+d*_,y*s,M]}let x=(y,M,_=0)=>g(y,K(f,l(h,y,s)[1],M),_);for(let[y,M]of[[0,.17],[.17,.58],[.58,.88],[.88,1]])i.patch(e.paint,32,6,(_,S)=>x(_,K(y,M,S)),d*s<0);i.patch(e.trim,34,6,(y,M)=>g(y,.105+.052*M,.034*gt(1,.88,y)+.027*Math.sin(mn*M)),s*d<0),i.patch(e.accent,30,1,(y,M)=>g(y,.108+.011*M,.052*gt(1,.94,y)),s*d<0);let m=(y,M,_=.006,S=14)=>i.tube(y,Array.from({length:S+1},(v,w)=>M(w/S)),_,6,S+1),p=(y,M,_=s*d<0)=>i.patch(y,19,6,M,_);if(n){let y=(S,v,w=.009)=>g(S*(.964-.092*v),.14+.221*v+.069*Math.sin(S*1.57)**2,w);p(e.trim,(S,v)=>y(S,v)),m(e.shadow,S=>y(S,1,.014),.019);for(let S=0;S<4;S++){let v=(S+.55)*.144,[w,,A]=y(v,0);i.box(e.shadow,w,.192,A,.025,.165,.242,.006,[.17,0,0])}let M=(S,v,w=.012)=>{let A=S*.979;return g(A,(a?.647:.606)-.021*S+.064*S*S+v*(a?.143:.106),w)};p(e.shadow,(S,v)=>M(S,v));for(let S of[0,1])m(e.trim,v=>M(v,S,.016),.012,24);m(e.tail,S=>M(S,.776,.02),.009,24);for(let S=0;S<(a?2:3);S++){let v=(a?.58:.53)+S*(a?.171:.137);m(e.stop,w=>M(v+w*.089,.16+w*.46,.021),.016,7),m(e.stop,w=>M(v+.083*w,.181,.021),.01,6)}m(e.reverse,S=>M(.327+.13*S,.33,.019),.01),m(e.tail,S=>g(S*.185+.659,.462+S*.026,.024),.01),m(e.trim,S=>g(S*.965,l(h,S*.965,s)[1]-.036,.016),.012);let _=a?.784:.71;for(let S=0;S<(a?1:2);S++){let[v,w,A]=g(_+S*.141,.263+.016*S,.039),b=a?.077:.055;i.beam(e.chrome,[v,w,A-.129],[v,w,A+.028],b*1.12,b,24),i.beam(e.shadow,[v,w,A+.027],[v,w,A+.03],b*.83,b*.86,24)}i.beam(e.chrome,g(0,a?.875:.763,.019),g(.088,a?.833:.722,.019),.009),i.beam(e.chrome,g(.088,a?.833:.722,.019),g(.046,a?.842:.727,.017),.008)}else{let y=(v,w,A=.005)=>g(v*(.515-.123*w),.174+w*(a?.267:.226)+.013*v*v,A);p(e.shadow,(v,w)=>y(v,w));for(let v=0;v<13;v++)m(e.trim,w=>y((v+.5)/13,w,.009),.003,5);for(let v=1;v<6;v++)m(e.trim,w=>y(w,v/6,.01),.004);m(e.rim,v=>y(v,1,.011),.008),m(e.trim,v=>y(1,v,.01),.013);let M=(v,w,A=.009)=>g(K(.59-.11*w,.947-.029*w,v),.192+w*(a?.248:.199)+.032*v,A);p(e.shadow,(v,w)=>M(v,w));for(let v=1;v<=3;v++)m(e.rim,w=>M(w,v/4,.012),.009);m(e.trim,v=>M(0,v,.008),.017),m(e.trim,v=>M(v,1,.01),.012);for(let v of[0,1])m(e.paint,w=>M(w,v,.013),.008);let _=(v,w,A=.012)=>{let b=K(a?.363:.344,a?.941:.934,v)-.027*w;return g(b,(a?.513:.43)+.027*v+.025*v*v+w*(a?.146:.125)*(.74+.26*Math.sin(v*mn)),A)};if(a){p(e.shadow,(v,w)=>g(.96*v,.485+.181*w,.009));for(let v of[.528,.746]){let[w,A,b]=g(v,.577,.024),T=v<.6?.064:.084;i.beam(e.rim,[w,A,b+.033],[w,A,b-.012],T,T,32),i.ball(e.lens,w,A,b-.01,T*.872,T*.872,.028,24),i.ball(e.head,w,A,b-.033,T*.41,T*.41,.012),i.push(e.day,new Mi(T*.788,.004,6,32).translate(w,A,b-.035))}m(e.amber,v=>g(.881,.512+.114*v,.03),.014)}else{p(e.shadow,(v,w)=>_(v,w));for(let v of[0,1])m(e.rim,w=>_(w,v,.014),.009);for(let v of[0,1])m(e.chrome,w=>_(v,w,.014),.005,5);for(let v=0;v<(a?2:3);v++){let w=(a?.365:.322)+(a?.34:.215)*v,[A,b,T]=_(w,.466,.022),C=a?.035:.025;i.ball(e.chrome,A,b,T,C*1.32,C,C*.62).ball(e.lens,A,b,T-.007,C*1.01,C*.78,C*.72),i.ball(e.head,A,b,T-.019,C*.58,C*.57,C*.25)}i.patch(e.glass,24,6,(v,w)=>_(v,w,.041+.007*Math.sin(w*mn)),s>0),m(e.day,v=>_(.052+.91*v,.838,.028),.0085),m(e.day,v=>_(.07+.134*v,.82-v*.62,.028),.008),m(e.amber,v=>_(.953,.18+v*.55,.023),.006,4)}if(m(e.trim,v=>g(v*.995,l(h,v*.995,s)[1]-.013,.004),.003),a){let v=(w,A)=>g(w*.39,.516+A*.119,.008);p(e.trim,v),m(e.chrome,w=>g(w*.39,.589,.018),.009)}let S=[g(0,a?.565:.493,.031),g(.064,a?.614:.534,.031)];i.beam(e.chrome,...S,.009),i.beam(e.chrome,S[1],g(.016,a?.606:.531,.03),.007)}}function J_(i,t,e){let{rs:n,back:s,roof:r}=t,o=n?r+.014:1.085,a=n?1.536:s-.085,l=n?.794:.994;for(let c of[-1,1]){let u=c*(n?.604:.55);n||(i.box(e.trim,u,o-.111,a-.044,.042,.244,.097,.014,[.22,0,0]),i.beam(e.rim,[u,o-.19,a-.178],[u,o,a-.03],.018),i.box(e.trim,u,o-.178,a-.109,.102,.032,.246,.011)),i.box(e.trim,l*c,o+.035,a,.019,.119,.274,.009,[-.142,0,0]),i.box(e.accent,l*c,o+.093,a,.021,.009,.245,.003,[-.142,0,0])}for(let c of[-1,1])i.patch(n?e.paint:e.trim,32,9,(u,h)=>{let d=(u*2-1)*l;return[d,o+.037*(d/l)**2+.038*(h-.36)**2+c*(.006+.014*Math.sin(h*mn)),a+.243*(h-.55)-.076*(d/l)**2]},c>0);i.box(e.stop,0,n?1.372:.823,n?1.558:s+.145,.324,.017,.019,.006)}function qf(i,t,e){let n=new ae;for(let s of[-1,1])for(let r of[0,1])$_(n,t,e,!!r,s);J_(n,t,e),n.build(i,"Aero and lights")}function K_(i,t){let e=new ae,n=t.radius,s=[[-.101,-.101],[-.12,-.079],[-.134,-.049],[-.132,-.036],[-.125,-.022],[-.111,-.008],[-.096,-.002],[-.077,0],[-.068,0],[-.064,-.009],[-.058,-.009],[-.054,0],[-.017,0],[-.014,-.009],[-.01,-.009],[-.007,0],[.028,0],[.031,-.009],[.036,-.009],[.039,0],[.067,0],[.071,-.008],[.075,-.008],[.079,0],[.099,-.003],[.113,-.01],[.125,-.022],[.132,-.039],[.132,-.05],[.131,-.051],[.133,-.054],[.128,-.075],[.117,-.091],[.101,-.105]];e.patch(i.rubber,56,s.length-1,(o,a,l,c)=>{let[u,h]=s[c],d=o*2*mn;return[u,Math.sin(d)*(n+h),Math.cos(d)*(n+h),o*3,a]},!0);let r=(o,a,l,c,u=48)=>e.push(o,new Mi(l,c,6,u).rotateY(mn/2).translate(a,0,0));r(i.rim,.112,.257,.015),r(i.chrome,.127,.256,.005),r(i.rubber,.13,.286,.0024),r(i.shadow,.111,.233,.019),e.beam(i.shadow,[-.118,0,0],[-.104,0,0],.26,.26,42),e.beam(i.rim,[.068,0,0],[.123,0,0],.071,.057,32),e.beam(i.shadow,[.12,0,0],[.13,0,0],.033,.03,24),r(i.chrome,.126,.031,.003,24);for(let o=0;o<5;o++){let a=o*2*mn/5,l=Math.cos(a),c=Math.sin(a);e.beam(i.chrome,[.119,.047*l,.047*c],[.13,.047*l,.047*c],.008,.007,6);for(let u of[-1,1]){let h=[.1,.056*l,.056*c],d=g=>{let x=a+u*.049+u*g*.163+g*.1,m=.054+.203*g;return[.101+.02*Math.sin(1.98*g),m*Math.cos(x),m*Math.sin(x)]},f=(g,x)=>{let[m,p,y]=d(g),M=.015-.005*g;return[m+M*Math.cos(x*2*mn),p-M*c*Math.sin(x*2*mn),y+M*l*Math.sin(x*2*mn),g,x]};e.patch(i.rim,6,7,f,!1),e.tube(i.chrome,[0,.4,.74,.974].map(g=>{let[x,m,p]=d(g);return[x+.013,m,p]}),.0045,4,5)}}for(let o=0;o<44;o++){let a=o*2*mn/44;for(let l of[-1,1]){let c=u=>[l*(.081+.032*u),(n+5e-4-.01*u*u)*Math.cos(a-.052*u),(n+5e-4-.01*u*u)*Math.sin(a-.052*u)];e.beam(i.shadow,c(0),c(1),.0027,.0022,3)}}return e}function Yf(i,t,e){let n=[],s=K_(e,t),r=new ae;r.beam(e.disc,[.026,0,0],[.045,0,0],.207,.207,40),r.beam(e.rim,[.043,0,0],[.08,0,0],.083,.083,24),r.box(e.caliper,.049,.013,.167,.062,.198,.066,.022),r.box(e.chrome,.082,.018,.164,.005,.078,.017,.002);for(let l=0;l<30;l++){let c=l*mn/15,u=.178*Math.cos(c),h=.178*Math.sin(c);r.beam(e.shadow,[.045,u,h],[.046,u,h],.006,.006,5)}let o,a;for(let l=0;l<4;l++){let c=l%2?1:-1,u=qt(i,"Hub "+["FL","FR","RL","RR"][l],c*t.track,t.radius,l<2?-t.front:t.rear),h=qt(u,"Axle"),d=qt(h,"Outboard"),f=qt(u,"Fixed caliper");if(d.scale.x=c,f.scale.x=c,!l)o=s.build(d,"Wheel"),a=r.build(f,"Brake");else{for(let g of o.children)d.add(g.clone());for(let g of a.children)f.add(g.clone())}n.push({hub:u,spindle:h})}return n}var Zf=2*Math.PI,He=-.372;function j_(i,t,e,n){let s=document.createElement("canvas");s.width=768,s.height=288;let r=s.getContext("2d"),o=new Mr(s);o.colorSpace=Pe,o.minFilter=we,o.generateMipmaps=!1;let a=pn("Instrument OLED",16777215,1.85,{map:o}),l=ve(i,new bn(.3,.1125),a,"Live instrument cluster",He,e,n);l.rotation.x=-.106;let c=t?"#ff9b3e":"#46ffe3";function u(g,x,m,p,y,M,_){r.beginPath(),r.arc(g,x,m,p,y),r.strokeStyle=_,r.lineWidth=M,r.stroke()}function h(g,x,m,p,y="#fff",M=800){r.font=M+" "+p+"px Arial, sans-serif",r.textAlign="center",r.fillStyle=y,r.fillText(g,x,m)}let d;function f(g){let x=Math.round(Math.abs(g.v)*3.6),m=g.v<-.35?"R":g.gear,p=Math.round(g.rpm/60),y=Math.round(100*g.tank),M=[x,m,p,y].join();if(M===d)return;d=M,r.fillStyle="#031018",r.fillRect(0,0,768,288);let _=Tt(g.rpm/8200);for(let S=0;S<40;S++){let v=K(.85,2.14,S/40)*Math.PI;u(382,201,187,v,v+.084,S%5?9:18,S/40<_?S>33?"#ff5543":c:"#304456")}for(let S=1;S<=8;S++){let v=K(.85,2.14,S/8)*Math.PI;h(S,382+153*Math.cos(v),212+153*Math.sin(v),22,S>6?"#ff7359":"#b4cdd9")}h(x,379,197,104),h("KM/H",382,233,24,"#b7ddea"),h("GEAR",119,115,22,"#9ab5cf"),h(m,119,195,79,c),h("RPM",644,111,22,"#9ab5cf"),h(Math.round(g.rpm),644,160,39),h("N\u2082O",635,216,24,c),r.fillStyle="#203649",r.fillRect(563,232,145,12),r.fillStyle=c,r.fillRect(563,232,y*1.45,12),r.fillStyle="#ffab5c",r.fillRect(58,221,122,4),o.needsUpdate=!0}return{update:f,tex:o}}function $f(i,t,e,n){let{rs:s,roof:r}=t,o=qt(i,"Cockpit"),a=new ae,l=s?.061:0,c=.798+l,u=c+.112,h=s?-.353:-.329;a.box(e.hide,0,c-.078,-.59,1.66,.267,.452,.071),a.box(e.trim,0,c-.018,-.431,1.655,.095,.184,.037),a.box(e.rim,0,c-.065,-.335,1.566,.016,.029,.005),a.box(e.day,0,c-.048,-.339,1.425,.0017,.032,8e-4),a.box(e.hide,0,.505,-.221,.361,.53,.53,.043,[-.297,0,0]),a.box(e.shadow,0,.486,.25,.333,.25,.821,.047),a.box(e.rim,0,.625,.241,.286,.024,.587,.012),a.box(e.trim,0,.637,.241,.264,.018,.56,.008);for(let M=0;M<6;M++)a.box(M===2?e.amber:e.rim,.086,.65,.115+M*.046,.038,.008,.028,.004);a.beam(e.chrome,[0,.644,.223],[0,.754,.213],.016),a.ball(e.hide,0,.75,.214,.044,.053,.045);for(let M of[-1,1]){let _=-He*M;a.box(e.hide,_,.555,.57,.534,.132,.561,.053),a.box(e.hide,_,.81,.799,.526,.678,.156,.065,[-.142,0,0]),a.box(e.trim,_,1.081+l,.847,.315,.226,.127,.055);for(let S of[-1,1])a.box(e.shadow,_+.22*S,.764,.686,.112,.462,.216,.047,[-.244,0,.063*S]),a.box(e.stripe,_+.103*S,.864,.683,.068,.378,.037,.013,[-.14,0,.037*S]);a.box(e.hide,M*.797,.664,0,.128,.389,1.452,.05),a.box(e.rim,M*.721,.794,.019,.031,.043,.297,.015),a.box(e.trim,M*.721,.795,.021,.019,.026,.252,.009);for(let S of[.596*M,.109*M]){a.beam(e.rim,[S,c-.007,-.406],[S,c-.007,-.285],.052,.048,24),a.beam(e.shadow,[S,c-.007,-.319],[S,c-.007,-.282],.041,.041,24);for(let v=-2;v<=2;v++)a.box(e.rim,S,c-.007+.012*v,-.281,.064,.004,.006,.001)}for(let S=0;S<4;S++)a.box(e.trim,M*(.015+.032*S),c-.149,-.275,.023,.024,.032,.005)}a.box(e.trim,He,u-.017,h-.076,.374,.191,.149,.041,[-.132,0,0]),a.box(e.shadow,He,u,h-.009,.311,.136,.036,.017,[-.106,0,0]),a.patch(e.hide,28,8,(M,_)=>{let S=M*Math.PI;return[He+.209*Math.cos(S),u-.048+.13*Math.sin(S)-_*_*.061,h+.042-_*.295]},!0),a.tube(e.rim,Array.from({length:24},(M,_)=>[He+.21*Math.cos(_*Math.PI/23),u-.048+.144*Math.sin(_*Math.PI/23),h+.043]),.006),a.beam(e.trim,[He,c-.039,-.292],[He,c-.028,-.107],.061,.047),a.box(e.shadow,0,c-.031,-.297,.093,.042,.032,.008),a.box(e.amber,0,c-.026,-.279,.021,.005,.003,.001),a.box(e.trim,.103,r-.117,s?-.418:-.219,.263,.079,.056,.019,[.066,-.18,0]),a.box(e.mirror,.1,r-.118,s?-.393:-.194,.237,.055,.02,.01,[.066,-.18,0]),a.beam(e.trim,[.098,r-.03,s?-.452:-.259],[.106,r-.11,s?-.421:-.226],.013);for(let M of[-1,1]){let _=[.784*M,.85+l,t.glassFront+.154],S=[.636*M,r-.063,t.topFront+.092];a.beam(e.hide,_,S,.038,.031);let v=[M*.63,c+.003,t.glassFront+.145];a.beam(e.trim,[M*.11,c-.013,t.glassFront+.04],v,.011,.007)}a.build(o,"Upholstery");let d=n?j_(o,s,u,h+.013):null,f=qt(o,"Column",He,c-.037,s?-.069:-.053);f.rotation.x=-.22;let g=qt(f,"Steering wheel"),x=new ae,m=(M,_)=>{let S=M*Zf,v=_*Zf,w=.169+.006*Math.cos(2*S),A=.016+.006*Math.cos(S)**6;return[(w+A*Math.cos(v))*Math.cos(S),Math.max(-.146,w*Math.sin(S))+A*Math.cos(v)*Math.sin(S),A*Math.sin(v)+.005*Math.cos(S*3)]};x.patch(e.hide,72,12,m),x.patch(e.accent,4,12,(M,_)=>m(.236+.028*M,_)),x.box(e.rim,0,-.018,.002,.107,.123,.019,.009),x.box(e.hide,0,-.001,.016,.138,.087,.044,.018);for(let M of[-1,1]){x.box(e.rim,M*.102,-.012,.002,.107,.034,.019,.008,[0,0,.094*M]),x.box(e.shadow,M*.101,-.009,.015,.06,.042,.016,.008);for(let _ of[-1,1])x.box(_>0?e.day:e.amber,M*.103+_*.012,-.008,.025,.012,.008,.003,.001);x.beam(e.chrome,[0,.013,.041],[M*.028,-.002,.041],.003),x.beam(e.chrome,[0,.003,.041],[M*.018,-.006,.041],.002),x.beam(e.rim,[M*.024,-.03,0],[M*.012,-.144,0],.009),x.box(e.trim,M*.126,.026,-.024,.031,.101,.014,.006,[0,0,.147*M])}x.build(g,"Steering");let p=qt(o,"Driver"),y=new ae;y.ball(e.trim,He,.841+l,.509,.198,.235,.141),y.ball(e.stripe,He,1.079+l,.487,.117,.141,.136),y.ball(e.lens,He,1.096+l,.452,.119,.065,.124);for(let M of[-1,1])y.beam(e.hide,[He+M*.163,.884+l,.435],[He+M*.179,.72+l,.234],.069,.047),y.beam(e.hide,[He+M*.179,.72+l,.234],[He+M*.151,.858+l,-.044],.051,.037),y.ball(e.trim,He+M*.153,.864+l,-.064,.043,.061,.046);return y.build(p,"Helmet and suit"),{body:o,steering:g,display:d,driverGroup:p}}var Xs=[["Mandarino",16737804,1515048,16765581,"27"],["Porcellana",15133935,1455952,16200988,"84"],["Laguna",237302,15727615,16173633,"08"],["Scarlatto",15014186,2493972,16761007,"61"],["Pineta",38526,16768141,2503998,"35"],["Limone",16763918,2631474,15723744,"92"]];function Q_(i,t){let[e,n,s,r,o]=Xs[t],a=i.pbr,l=(h,d,f,g,x=.047,m={},p="hide")=>{let y=a(h,p,d,f,g,x,{side:ce,...m});return dn(y,M=>{M.fragmentShader=M.fragmentShader.replace("#include <map_fragment>",`
      vec4 sampleBase=texture2D(map,vMapUv);
      diffuseColor.rgb*=vec3(.85+.46*dot(sampleBase.rgb,vec3(.33)));
      `)},"microsurface"),y},c={paint:l("Enamel "+e,n,.34,.48,.038,{clearcoat:1,clearcoatRoughness:.09,envMapIntensity:2.45}),stripe:l("Race stripe",s,.45,.31,.039,{clearcoat:.88,clearcoatRoughness:.116}),accent:l("Piping",r,.39,.27),caliper:l("Ceramic orange",16726290,.39,.18),glass:Os("Solar glass",new Gi({color:1648694,transparent:!0,opacity:.653,depthWrite:!1,metalness:.12,roughness:.089,clearcoat:1,clearcoatRoughness:.051,envMapIntensity:3.45})),chrome:l("Polished forged alloy",13488600,.32,.88,.012,{},"alloy"),rim:l("Graphite",8620177,.45,.8,.049,{},"alloy"),disc:l("Carbon ceramic",9605784,.72,.59,.071,{},"alloy"),trim:l("Anodized trim",1843239,.71,.21,.08),hide:l("Nappa",2435118,1.16,0,.36),seam:l("Rubber reveal",592656,1,0),rubber:a("Radial rubber","rubber",12763320,1.13,.025,.63,{side:ce}),shadow:l("ABS",592397,.98,0,.21),mirror:l("Mirror",9087933,.18,.89,.018,{envMapIntensity:1.92},"alloy"),lens:l("Projector",2377571,.21,.3,.031,{clearcoat:1,clearcoatRoughness:.055}),tail:pn("Tail",16716836,1.36),stop:pn("Stop",16718121,.8),reverse:pn("Reverse",15199732,.42),head:pn("Headlight",15858943,1.65),day:pn("Running light",16774625,2.3),amber:pn("Signal",16741642,1)},u={value:1};for(let h of Object.values(c))h.isMeshBasicMaterial?h.side=ce:h.isMeshStandardMaterial&&(h.userData.beamGain=u,dn(h,d=>{d.uniforms.beamGain=u,d.fragmentShader=`uniform float beamGain;
`+d.fragmentShader.replace("#include <lights_fragment_end>",`
       #include <lights_fragment_end>
       reflectedLight.directDiffuse*=beamGain;
       reflectedLight.directSpecular*=beamGain;
       `)},"vehicle exposure"));return c}var t1=["abcdef","bc","abged","abgcd","fgbc","afgcd","afgecd","abc","abcdefg","abcdfg"],e1={a:[0,2,1,2],b:[1,2,1,1],c:[1,1,1,0],d:[1,0,0,0],e:[0,0,0,1],f:[0,1,0,2],g:[0,1,1,1]};function n1(i,t,e,n){let s=new ae;for(let l of[-1,1]){let c=(u,h,d=.005)=>{let f=.445+.223*h,g=-.281-.345*u*l+.048*(.5-h)*l;return[l*(t.contour(g,f)+d),f,g]};s.patch(e.stripe,12,7,(u,h)=>c(u-.5,h),l<0),s.patch(e.accent,10,1,(u,h)=>c(u-.5,.93+.07*h,.008),l<0);for(let u of[0,1])for(let h of t1[+n[u]]){let[d,f,g,x]=e1[h],m=(p,y)=>c(-.267+u*.303+.228*p,.132+.352*y,.013);s.tube(e.paint,[m(d,f),m((d+g)*.5,(f+x)*.5),m(g,x)],.011,5,5)}}let r=t.back+.189,o=t.rs?.493:.48;s.box(e.trim,0,o,r,.361,.114,.025,.01),s.box(e.rim,0,o,r+.014,.337,.101,.01,.005),s.box(e.shadow,0,o,r+.018,.32,.087,.009,.004);let a={A:[[0,0,.5,1],[.5,1,1,0],[.25,.4,.75,.4]],L:[[0,1,0,0],[0,0,1,0]],B:[[0,1,0,0],[0,1,.8,1],[.8,1,1,.77],[1,.77,.8,.5],[0,.5,.8,.5],[.8,.5,1,.22],[1,.22,.8,0],[.8,0,0,0]]};for(let[l,c]of[..."ALBA"].entries())for(let[u,h,d,f]of a[c]){let g=(x,m)=>[(l-1.5)*.062+(x-.5)*.043,o+(m-.5)*.053,r+.024];s.beam(e.day,g(u,h),g(d,f),.0037,.0037,4)}s.build(i,"Identity")}function i1(i,t){let e=Os("Undercarriage occlusion",new ge({depthWrite:!1,transparent:!0,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-4,vertexShader:`varying vec2 card;
     void main(){card=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 card;
     void main(){
       vec2 v=abs(card);
       float hull=(1.-smoothstep(.43,.94,v.x))*(1.-smoothstep(.54,.99,v.y));
       float tire=1.-smoothstep(.0,.19,length((v-vec2(.58,.47))*vec2(1.,1.46)));
       gl_FragColor=vec4(0.,0.,.002,max(hull*.88,tire*.93));
     }`})),n=on(7,13,(r,o)=>[r,0,o],!0),s=ve(i,n,e,"Ground contact");return s.frustumCulled=!1,s.renderOrder=1,s}function Jf(i,t,e=0,n=0,s=!0){let r=Gs[e],o=Q_(t,n),a=qt(i,"Chassis \xB7 "+r.name),l=qt(a,"Sprung body"),c=Xf(l,r,o,e);qf(l,c,o),n1(l,c,o,Xs[n][4]);let u=$f(l,c,o,s),h=Yf(a,r,o),d=i1(i,r),f=qt(l,"Driver eye",-.372,e?1.191:1.126,e?.374:.416),g={root:a,body:l,k:o,cab:u,hubs:h,design:c,eye:f,m:r,type:e,livery:n,patch:d};function x(m,p,y=!1,M=!1){a.position.set(m.x,m.y,m.z),a.rotation.set(m.grade,-m.h,m.bank,"YXZ"),l.rotation.set(m.pitch,0,m.roll);let _=.002;for(let A=0;A<4;A++){let b=m.travel[A]+m.pitch*h[A].hub.position.z-m.roll*h[A].hub.position.x;_=Math.max(_,b-.042)}l.position.set(.35*m.roll,_,-.35*m.pitch);for(let[A,{hub:b,spindle:T}]of h.entries())b.position.y=r.radius+m.travel[A],b.rotation.y=A>1?0:-Math.atan(Math.tan(m.steer)/(1-Math.tan(m.steer)*b.position.x/(r.front+r.rear))),T.rotation.x=-m.spin;u.steering.rotation.z=-m.steer*9.26,u.driverGroup.visible=!y,u.display&&y&&u.display.update(m),o.paint.userData.beamGain.value=M?.052:1,o.stop.color.set(16714258).multiplyScalar(m.brake>.08?6.9:M?1.65:.48),o.tail.color.set(16716571).multiplyScalar(M?2.65:1.13),o.reverse.color.set(15003135).multiplyScalar(m.v<-.3?3:.16),o.head.color.set(15858943).multiplyScalar(M?8:1.8),o.glass.visible=!y;let S=Math.cos(m.h),v=Math.sin(m.h),w=d.geometry.attributes.position;for(let A=0;A<w.count;A++){let b=(A%8/7-.5)*2.85,T=(.5-Math.floor(A/8)/13)*5.54,C=m.x+b*S+T*v,I=m.z+b*v-T*S;w.setXYZ(A,C,p.ray(C,I),I)}w.needsUpdate=!0,a.updateMatrixWorld(!0)}return g.sync=x,g}function uh(i,t,e,n){let s=t.eye;s.getWorldPosition(i.position),s.getWorldQuaternion(i.quaternion),i.position.y+=.0016*Math.sin(n*31)*Tt(e.v/45),i.rotateX(-.135-e.pitch*.42),i.rotateY(-e.steer*.25),i.rotateZ(-e.roll*.63);let r=64+3*e.boost+Tt(e.v/45)*2;i.fov!==r&&(i.fov=r,i.updateProjectionMatrix())}function Kf(i){let t=new Set,e=0,n=0;return i.root.traverse(s=>{if(s.isMesh&&!s.userData.lodOnly){let r=(s.geometry.index?.count??s.geometry.attributes.position.count)/3;e+=r,t.add(s.material)}}),i.cab.body.traverse(s=>{s.isMesh&&n++}),{model:i.m.name,triangles:e,materials:t.size,interiorMeshes:n,wheelHubs:i.hubs.filter(s=>s.hub.parent===i.root).map(s=>s.hub.name),steeringNode:i.cab.steering.name,steeringRotation:i.cab.steering.rotation.z}}var s1=`
attribute vec4 data;
varying vec4 vData;
varying vec3 vWorld;
varying vec3 vSlope;
`,r1=`
varying vec4 vData;
varying vec3 vWorld;
varying vec3 vSlope;
uniform sampler2D extraC,extraN,extraA,otherC,otherN,otherA;
uniform vec4 zones;
float stripe(float d,float halfWidth){
 float fw=clamp(fwidth(d)*.56,.0005,.16);
 return 1.-smoothstep(halfWidth-fw,halfWidth+fw,abs(d));
}
float gridMark(vec2 p){
 vec2 q=abs(p);
 return max(stripe(q.x-1.33,.06)*step(q.y,1.69),stripe(q.y-1.69,.065)*step(q.x,1.33)*step(.64,q.x));
}
vec3 rotateNormal(vec3 sampled,vec3 N){
 vec3 px=dFdx(vWorld),py=dFdy(vWorld);
 vec3 tangent=normalize(px*py.z-py*px.z);
 vec3 binormal=normalize(py*px.x-px*py.x);
 return normalize(N+(tangent*sampled.x+binormal*sampled.y));
}
`,o1=`
 vec2 rs=vData.xy;
 float w=vData.z,l=rs.x,s=rs.y,edge=abs(l)-w;
 float bend=smoothstep(.005,.022,abs(vData.w));
 float beach=(1.-smoothstep(zones.x-60.,zones.x+34.,s))+smoothstep(zones.w-85.,zones.w-26.,s);
 float town=smoothstep(zones.y-18.,zones.y+3.,s)*(1.-smoothstep(zones.z-5.,zones.z+12.,s));
 vec2 uv=rs*vec2(.188,.189);
 vec3 asphalt=texture2D(map,uv).rgb;
 vec3 alt=texture2D(map,vec2(-uv.y,uv.x)*.823).rgb;
 vec3 pattern=texture2D(map,rs*vec2(.057,.027)).rgb;
 float broad=clamp(pattern.g*35.,0.,1.);
 float blendArea=smoothstep(.17,.58,broad+.12*sin(s*.23+l));
 asphalt=mix(asphalt,alt,.16+.43*blendArea)*vec3(3.54,4.09,4.86);
 vec3 arm=texture2D(roughnessMap,uv).rgb;
 float rubber=0.;
 float rline=l-clamp(vData.w*103.,-2.7,2.7);
 for(int n=0;n<3;n++){
    float line=rline+1.79*float(n-1)+.175*sin(.022*s+1.2*float(n));
    rubber+=exp(-line*line*3.)*(.12+bend*.21);
 }
 float skid=0.;
 float groove=abs(l-.8*sin(s*.038)-vData.w*97.);
 skid+=stripe(groove-.84,.104)*smoothstep(.34,.87,sin(.099*s))*bend;
 float scar=stripe(l-.052*sin(s*.75)-.026*sin(s*2.2)-3.36,.013)*smoothstep(-.2,.52,sin(.118*s));
 asphalt*=1.-rubber-.31*skid-.57*scar;
 asphalt*=.85+.23*broad+.07*clamp(alt.r*39.,0.,1.);
 float grit=clamp(4.*asphalt.r+asphalt.g*2.7+pattern.g*10.,0.,1.);
 float outside=stripe(edge+.326,.078);
 float dash=stripe(l,.072)*(1.-smoothstep(3.53,3.64,mod(s+4.,11.9)))*(1.-town);
 float doubleLine=max(stripe(abs(l)-.125,.046),stripe(l,.025)*.3);
 dash=mix(dash,doubleLine,smoothstep(.001,.012,abs(vData.w))*(1.-beach)*(1.-town));
 float center=max(dash,outside);
 float a=s>zones.w-48.?s-zones.w:s;
 if(abs(a)<36.){
   center=outside;
   for(int i=0;i<6;i++){
     vec2 rel=vec2(l-2.35*mix(-1.,1.,mod(float(i),2.)),a+4.9*float(i));
     center=max(center,gridMark(rel));
   }
   float checker=mod(floor(l*2.7)+floor((a-10.)*2.7),2.);
   if(abs(a-10.)<.74){asphalt*=.26;center=checker;}
   center=max(center,stripe(abs(a-10.)-.845,.049));
 }
 vec3 paint=mix(vec3(.78,.783,.68),vec3(.95,.68,.177),step(0.,edge+.5)*town);
 asphalt=mix(asphalt,paint*(.63+.48*arm.r),center*clamp(.51+grit*.787,0.,1.));
 vec3 verge=texture2D(extraC,rs*.352).rgb;
 vec3 sandstone=texture2D(otherC,vWorld.xz*.31).rgb;
 float drift=beach*clamp(.5+.31*sin(.087*s)+.18*sin(.309*s)+.13*sin(.764*s),0.,1.);
 float fleck=clamp((sandstone.r-.172)*3.85,-.28,.43)+.09*(grit-.4);
 float sandMask=smoothstep(-.17,.096,edge+drift*1.38-.38+fleck)*beach;
 float gutter=smoothstep(.032,.065,edge);
 float curb=(.67+.33*smoothstep(.05,.21,bend))*(1.-beach);
 vec3 concrete=verge*(1.01+.27*arm.r);
 float kerb=stripe(edge-.231,.213)*curb*(1.-town);
 float panels=mod(floor(s/1.37),2.);
 concrete=mix(concrete,concrete*mix(vec3(.92),vec3(1.24,.145,.075),panels),kerb);
 concrete*=1.-stripe(mod(s,1.37),.012)*.34;
 concrete*=mix(.68,1.,smoothstep(.052,.18,edge));
 vec3 sand=sandstone*vec3(1.54,1.45,1.31);
 float gravel=clamp(gutter*(1.-beach)+.42*smoothstep(-.34,.01,edge+.24*fleck),0.,1.);
 vec3 base=mix(asphalt,concrete,gravel);
 base=mix(base,sand,sandMask);
 diffuseColor.rgb=base;
`,a1=`
 vec3 nr=texture2D(normalMap,uv).xyz*2.-1.;
 nr=mix(nr,texture2D(extraN,rs*.352).xyz*2.-1.,gravel);
 nr=mix(nr,texture2D(otherN,vWorld.xz*.31).xyz*2.-1.,sandMask);
 nr.xy*=vec2(.715);
 normal=normalize(tbn*nr);
`,l1=`
 float roughnessFactor=clamp(arm.g*(.868-.245*rubber-.158*skid)+.06*(broad-.5),.36,.97);
 roughnessFactor=mix(roughnessFactor,texture2D(extraA,rs*.352).g,gravel);
 roughnessFactor=mix(roughnessFactor,texture2D(otherA,vWorld.xz*.31).g,sandMask);
`,c1=`
uniform sampler2D forestC,forestN;

vec4 triTex(sampler2D tex,vec3 p,vec3 w){
 return texture2D(tex,p.zy)*w.x+texture2D(tex,p.xz)*w.y+texture2D(tex,p.xy)*w.z;
}
`,h1=`
 vec3 n=normalize(vSlope),weights=pow(abs(n),vec3(4.));
 weights/=max(.0001,dot(weights,vec3(1.)));
 vec3 p=vWorld*.211;
 vec2 uv=p.xz*1.21;
 // Distort only the macro coordinates, using the scanned rock field.
 vec3 vein=texture2D(extraC,(vWorld.xz+vWorld.y*vec2(.37,.56))*.0315).rgb;
 p+=.87*(vein-.224);
 p.y+=.075*p.z-.092*p.x;
 vec3 rock=triTex(extraC,p,weights).rgb;
 float mottling=clamp(texture2D(map,uv*.207).g*10.,0.,1.);
 vec3 q=p*.537+vec3(7.38,1.72,-1.86);
 q.xz=mat2(.862,.506,-.506,.862)*q.xz;
 rock=mix(rock,triTex(extraC,q,weights).rgb,.22+.35*mottling);
 rock=rock*(.742+1.35*vein.r);
 
 vec3 turf=texture2D(map,uv).rgb*vec3(1.36,1.76,2.04);
 float leaves=smoothstep(402.,566.,vWorld.x)+.74*smoothstep(150.,311.,vWorld.z)*smoothstep(95.,346.,vWorld.x);
 leaves=clamp(leaves,0.,.846)*(1.-vData.z);
 turf=mix(turf,texture2D(forestC,vWorld.xz*.289).rgb*vec3(1.22,1.14,1.),leaves);
 vec3 sand=texture2D(otherC,vWorld.xz*.31).rgb*vec3(1.54,1.45,1.31);
 sand=mix(sand,texture2D(otherC,uv.yx*.436).rgb*vec3(1.39,1.36,1.23),.245*mottling);
 float beach=smoothstep(.11,.92,vData.x+.21*(mottling-.4));
 float cliff=clamp(vData.y+(1.-smoothstep(.24,.78,n.y))*.94+(.55-mottling)*.13,0.,1.);
 float wet=1.-smoothstep(.08,.76,vWorld.y-.072*mottling);
 sand*=mix(vec3(1.),vec3(.52,.455,.362),wet);
 vec3 surface=mix(mix(turf,sand,beach),rock*vec3(1.454,1.626,1.764),cliff);
 surface*=.922+.16*mottling;
 surface*=mix(1.,.68+.22*mottling,smoothstep(15.,83.,vData.w));
 diffuseColor.rgb=surface;
`,u1=`
 vec3 nr=texture2D(normalMap,uv).xyz*2.-1.;
 nr=mix(nr,texture2D(forestN,vWorld.xz*.289).xyz*2.-1.,leaves);
 nr=mix(nr,texture2D(otherN,vWorld.xz*.31).xyz*2.-1.,beach);
 nr.xy*=.69-.44*wet;
 vec3 smoothN=normalize(tbn*nr);
 vec3 bump=triTex(extraN,p,weights).xyz*2.-1.;
 vec3 rockN=normalize(n+vec3(bump.x*(1.-weights.x),bump.y*(1.-weights.y),bump.x*weights.x+bump.y*weights.y)*.785);
 normal=normalize(mix(smoothN,mat3(viewMatrix)*rockN,cliff));
`,f1=`
 float roughnessFactor=mix(texture2D(roughnessMap,uv).g,texture2D(forestC,vWorld.xz*.289).a,leaves);
 roughnessFactor=mix(roughnessFactor,texture2D(otherA,vWorld.xz*.31).g,beach);
 roughnessFactor=mix(roughnessFactor,triTex(extraA,p,weights).g,cliff);
 roughnessFactor=mix(roughnessFactor,.225,wet);
`;function jf(i,t){let{w:e,lib:n}=i,s=t?"road":"soil",r=n.sets[t?"curb":"limestone"],o=n.sets.beach,a=n.pbr(t?"Asphalt and markings":"Stratified terrain",s,16777215,1,0,1),l=e.r;return t||(a.aoMap=null),dn(a,c=>{let u={zones:new Kt(l.z2,l.z3,l.z4,l.length),extraC:r.map,extraN:r.normalMap,extraA:r.roughnessMap,otherC:o.map,otherN:o.normalMap,otherA:o.roughnessMap};t||Object.assign(u,{forestC:n.sets.loam.map,forestN:n.sets.loam.normalMap});for(let[h,d]of Object.entries(u))c.uniforms[h]={value:d};c.vertexShader=s1+c.vertexShader.replace("#include <begin_vertex>",`
    #include <begin_vertex>
    vWorld=position;vSlope=normal;vData=data;`),c.fragmentShader=r1+(t?"":c1)+c.fragmentShader.replace("#include <map_fragment>",t?o1:h1).replace("#include <normal_fragment_maps>",t?a1:u1).replace("#include <roughnessmap_fragment>",t?l1:f1)},t?"grid-and-verge":"triplanar-cliff"),a.userData.cladding=!t,a}function Qf(i,t,e,n,s,r=!0){let o=new Map,a=t.attributes.position.array,l=t.index.array;for(let c=0;c<l.length;c+=3){let u=l[c]*3,h=Math.floor(a[u]/s)+Math.floor(a[u+2]/s)*1024;o.has(h)||o.set(h,[]),o.get(h).push(l[c],l[c+1],l[c+2])}for(let[c,u]of o){let h=new de;for(let[x,m]of Object.entries(t.attributes))h.setAttribute(x,m);h.setIndex(u);let d=new rn,f=ie();for(let x of u)d.expandByPoint(f.fromArray(a,x*3));h.boundingBox=d,h.boundingSphere=d.getBoundingSphere(new Pn);let g=ve(i,h,e,n+" "+c);g.castShadow=r}}function td(i){let{w:t,scene:e}=i,n=th(t.road),s=th(t.terrain),r=new Float32Array(t.road.xyz.length/3*2),o=t.road.attr;for(let l=0;l<r.length/2;l++)r[l*2]=o[l*4]*.188,r[l*2+1]=o[l*4+1]*.189,o[l*4+3]=t.r.at(Math.floor(l/9)).k;n.setAttribute("uv",new fe(r,2));let a=new Float32Array(t.terrain.xyz.length/3*2);for(let l=0;l<a.length/2;l++)a[l*2]=t.terrain.xyz[l*3]*.23,a[l*2+1]=t.terrain.xyz[l*3+2]*.23;s.setAttribute("uv",new fe(a,2)),i.landMat=jf(i,!1),i.roadMat=jf(i,!0),Qf(qt(e,"Heightfield"),s,i.landMat,"Terrain",148),Qf(qt(e,"Pavement"),n,i.roadMat,"Ribbon",120,!1)}function qs(i,t,e,n,s=1){let r=new Tr(1,2),o=r.attributes.position,a=n()*6.283,l=.43*(n()-.5),c=.34*n();for(let u=0;u<o.count;u++){let h=o.getX(u),d=o.getY(u),f=o.getZ(u),g=1+.113*Math.sin(6.4*h+f*5+a)*Math.cos(4.1*d-a)+.078*Math.cos(7*f+9*d-a);h=(h*g+c*d)*t,f*=t*g*s,d=e*(Math.min(d,.77+.07*h/t)*g+.18*f/t);let x=h*Math.cos(a)+f*Math.sin(a),m=f*Math.cos(a)-h*Math.sin(a);o.setXYZ(u,i.x+x,i.y+d+l*x,i.z+m),r.attributes.uv.setXY(u,(h+f*.51)/2.45,d/2.45+f*.163)}return r.computeVertexNormals(),r}function d1(i){let{scene:t,lib:e,w:n}=i,s=n.r,r=Ae(s.cfg.seed+91),o=qt(t,"Intertidal rock pools"),a=e.pbr("Salt-eroded limestone","limestone",14079711,.99,0,1.22);dn(a,c=>{c.vertexShader=`varying float waterline;
`+c.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
waterline=position.y;`),c.fragmentShader=`varying float waterline;
`+c.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
diffuseColor.rgb*=mix(vec3(.28,.31,.36),vec3(1.22),smoothstep(-.07,.51,waterline));`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
roughnessFactor*=mix(.32,1.,smoothstep(.02,.56,waterline));`)},"tide");let l=0;for(let c of[-8,38,75,132,179,218,269,316,341,398,445,463,493,531,610,719,941,1105,1241]){let u=[],h=11;for(;h<78&&n.ground(c,-h).y>.08;)h+=.52;let d=11+Math.floor(r()*21);for(let f=0;f<d;f++){let g=c+(r()-.5)*23,x=h+r()*10-4,m=n.ground(g,-x);if(m.y>2.7||m.y<-4.5)continue;let p=(.22+r()**2*2.2)*(c>490?1.6:1),y={...m,id:"shore"+l++,kind:"rock",rigid:!0,radius:p*1.47};if(!(Wn(s,y)<3.2)&&(n.obstacles.push(y),u.push(qs(m,p,p*(.51+r()*.54),r,.64+.56*r())),f%3===0))for(let M=0;M<8;M++){let _=n.ground(g+r()*6-3,-x+r()*4);u.push(qs(_,.077+r()*.24,.09+r()*.16,r,.76))}}u.length&&ve(o,Ve(u),a,"Reef "+c)}return o}function p1(i,t){let{gpu:e,w:n,scene:s}=i,r=n.terrain.box,o=r.x1-r.x0+333,a=Math.max(r.z1-r.z0+625,(r.x1-r.x0)*2.16),l=(r.x0+r.x1)*.5,c=(r.z0+r.z1)*.5,u=new Ln(-o/2,o/2,a/2,-a/2,1,260);u.position.set(l,151,c),u.up.set(0,0,-1),u.lookAt(l,0,c),u.layers.set(4);for(let f of[t,s.getObjectByName("Heightfield")])f.traverse(g=>g.layers.enable(4));let h=new Ke(3072,3584,{type:qe,minFilter:we,magFilter:we}),d=new ge({side:ce,vertexShader:`varying float h;
 void main(){h=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying float h;
 void main(){gl_FragColor=vec4(h,0.,0.,1.);}`});return s.overrideMaterial=d,e.shadowMap.enabled=!1,e.setRenderTarget(h),e.render(s,u),e.setRenderTarget(null),e.shadowMap.enabled=!0,s.overrideMaterial=null,d.dispose(),{target:h,area:new Kt(l,c,o,a)}}var ed=`
uniform float time;
float height(vec2 p){
 return .074*sin(dot(p,vec2(1.022,.338))-time*1.315+.314*sin(.46*p.y))
   +.04*sin(dot(p,vec2(1.774,-.445))-time*1.86)
   +.044*sin(dot(p,vec2(.53,.358))-time*.934)
   +.016*sin(dot(p,vec2(2.748,-2.08))-time*2.44);
}
`,m1=ed+`
varying vec3 water;
void main(){
 water=position;
 water.y=height(position.xz)+.042;
 gl_Position=projectionMatrix*viewMatrix*vec4(water,1.);
}`,g1=ed+`
varying vec3 water;
uniform vec3 sun;
uniform vec4 area;
uniform sampler2D depthChart,panorama;
uniform float night,azimuth;
float bottom(vec2 p){
 vec2 uv=(p-area.xy)/area.zw*vec2(1.,-1.)+.5;
 if(any(greaterThan(abs(uv-.5),vec2(.5))))return -14.;
 vec4 depth=texture2D(depthChart,uv);return depth.a>.5?depth.r:-16.;
}
float randomWave(vec2 x){
 vec3 v=fract(vec3(x.xyx)*vec3(.167,.183,.124));
 v+=dot(v,v.yzx+21.471);
 return fract((v.x+v.y)*v.z);
}
float chop(vec2 t){
 vec2 p=floor(t),f=fract(t);f=f*f*(3.-2.*f);
 return mix(mix(randomWave(p),randomWave(p+vec2(1,0)),f.x),mix(randomWave(p+vec2(0,1)),randomWave(p+vec2(1)),f.x),f.y);
}
void main(){
 vec2 p=water.xz;
 vec3 view=normalize(cameraPosition-water);
 float dist=distance(water,cameraPosition);
 if(isOrthographic){view=vec3(0.,1.,0.);dist=151.;}
 float detail=1.-smoothstep(7.,130.,dist);
 vec2 drift=p+vec2(-.66,.23)*time;
 float f=chop(drift*vec2(1.7,3.2))*.42+chop(.2*p)*.5+chop(drift*8.)*.18;
 vec2 slope=vec2(height(p-vec2(.08,0))-height(p+vec2(.08,0)),height(p-vec2(0,.08))-height(p+vec2(0,.08)))*6.25;
 slope+=vec2(chop(drift*4.52)-.5,chop(drift.yx*4.87)-.5)*.174*detail;
 float farSea=smoothstep(61.,275.,dist);
 slope=mix(slope,vec2(chop(drift*.21)-.5,chop(drift.yx*.31)-.5)*.081,farSea);
 vec3 n=normalize(vec3(slope.x,1.,slope.y));
 float depth=max(0.,height(p)-bottom(p+.41*slope));
 float surfDepth=max(0.,depth+(f-.46)*.118);
 
 float fresnel=.031+.66*pow(clamp(1.-dot(view,n),0.,1.),4.8);
 vec3 refl=reflect(-view,n);
 float glint=max(0.,dot(refl,sun));
 float r=max(.004,refl.y);
 vec2 skyUV=vec2(.5+(atan(refl.z,refl.x)+azimuth)*.159155,.5+asin(min(1.,r))*.31831);
 vec3 sky=mix(vec3(.245,.402,.62),vec3(.062,.191,.35),smoothstep(.025,.57,r));
 sky=mix(sky,texture2D(panorama,skyUV).rgb,.38);
 sky+=vec3(.86,.406,.167)*pow(glint,34.);
 // Ray samples in the reflected direction approximate local cliff and
 // rock occlusion. Light-absorption length increases offshore.
 float hit=0.;
 if(dist<370.){
   for(int i=0;i<8;i++){
     float s=.57*exp2(float(i)*1.17);
     float dy=bottom(p+refl.xz*s)-s*r;
     hit=max(hit,smoothstep(-.08,.3,dy));
   }
 }
 sky=mix(sky,vec3(.127,.098,.074),hit*.84);
 vec3 sea=mix(vec3(.041,.396,.435),vec3(.008,.084,.165),1.-exp(-.336*depth));
 sea=mix(sea,vec3(.009,.069,.15),smoothstep(45.,670.,dist));
 vec3 c=mix(sea,sky,fresnel);
 c+=vec3(1.,.68,.336)*(pow(glint,840.)*9.+pow(glint,74.)*.31)*(1.-hit);
 if(night>.5)c=c*vec3(.026,.065,.137)+vec3(.25,.43,.73)*(pow(glint,580.)*4.1+pow(glint,59.)*.41)*(1.-hit);
 float foam=0.;
 if(dist<325.){
  float adj=max(max(bottom(p+vec2(.41,0)),bottom(p+vec2(-.41,0))),max(bottom(p+vec2(0,.41)),bottom(p+vec2(0,-.41))));
  float shore=1.-smoothstep(.043,.235,surfDepth);
  float curl=sin(23.*depth+time*2.4+f*3.)*.142;
  foam=smoothstep(.62,.829,f+curl+shore*.34)*shore;
  foam+=smoothstep(.43,.71,f+.09)*(1.-smoothstep(-.046,.125,water.y-adj));
  foam+=.245*(1.-smoothstep(.0,.062,surfDepth));
  foam*=.44+.47*chop(27.*p-.33*time);
 }
 foam=clamp(foam,0.,1.);
 c=mix(c,mix(vec3(1.18,1.16,1.057),vec3(.098,.142,.236),night),foam);
 c=mix(c,mix(vec3(.576,.69,.87)+vec3(.79,.335,.092)*pow(glint,7.),vec3(.018,.034,.073),night),smoothstep(230.,1650.,dist));
 float alpha=max(foam,mix(.028,.985,1.-exp(-depth*1.35))+fresnel*.32*smoothstep(.01,.17,depth));
 gl_FragColor=vec4(c,smoothstep(.005,.083,surfDepth)*clamp(alpha,0.,1.));
}`;function nd(i){let t=d1(i),{area:e,target:n}=p1(i,t),s=new ge({name:"Channel \xB7 surf and reflection",vertexShader:m1,fragmentShader:g1,transparent:!0,depthWrite:!0,uniforms:{...i.u,depthChart:{value:n.texture},area:{value:e}}}),{w:r,scene:o}=i,a=r.terrain.box,l=(a.z1+a.z0)*.5,c=r.r.pose(170,-37).x;function u(f,g,x){let m=f*2-1;return m*g+Math.sign(m)*Math.pow(Math.abs(m),x)*(2700-g)}let h=on(268,572,(f,g)=>[c+u(f,103,8),0,l+u(g,761,9)],!0),d=ve(o,h,s,"Sea");d.renderOrder=-2,i.sea={water:d,rocks:t,target:n}}var jr=Math.PI*2,dl=class{constructor(t){this.pipe=t,this.root=qt(t.scene,"Botanical layers"),this.catalog=new Map,this.cells=new Map,this.counts={},this.seed=Ae(t.w.r.cfg.seed+1803)}define(t,e,n){this.catalog.set(t,{groups:e,stratum:n})}plant(t,e,n=1,s=this.seed()*jr,r=.28){let{w:o}=this.pipe;if(!Number.isFinite(e.y)||e.y<.18)return!1;let{stratum:a}=this.catalog.get(t),l=a==="canopy",c={...e,id:t+o.obstacles.length,kind:t,rigid:l,radius:r*n};if(l&&(Wn(o.r,c)<3.01||o.buildings.some(h=>{let d=c.x-h.x,f=c.z-h.z;return Math.abs(d*h.rx+f*h.rz)<h.hx+n&&Math.abs(f*h.rx-d*h.rz)<h.hz+n}))||Math.abs(e.s-o.r.bridge)<o.r.span*.5+2&&Math.abs(e.l)<12)return!1;let u=t+"/"+Math.floor(e.x/92)+"/"+Math.floor(e.z/92);return this.cells.has(u)||this.cells.set(u,{name:t,instances:[]}),this.cells.get(u).instances.push({p:e,size:n,yaw:s,tint:.74+.47*this.seed()}),(l||a==="shrub")&&o.obstacles.push(c),this.counts[t]=(this.counts[t]||0)+1,!0}finish(){let t=this.pipe.w,e=new jt;for(let[n,{name:s,instances:r}]of this.cells){let{groups:o,stratum:a}=this.catalog.get(s);for(let[l,c,u=!0]of o){let h=new vr(l,c,r.length);h.name=s+" \xB7 "+c.name,h.castShadow=u,h.receiveShadow=!0,h.userData={stratum:a,species:s,zone:t.r.zone(r[0].p.s)};let d=9999;for(let[f,{p:g,size:x,yaw:m,tint:p}]of r.entries())d=Math.min(d,Math.abs(g.l)),e.makeRotationY(m),e.scale(ie(x,x,x)),e.setPosition(g.x,g.y-.035,g.z),h.setMatrixAt(f,e),h.setColorAt(f,new Ft(p,p*.965+.031,p*.96));h.computeBoundingSphere(),d>39&&(h.userData.farFlora=!0),a==="cover"&&(h.castShadow=!1),this.root.add(h)}}this.cells.clear()}};function Ai(i,t,e,n,s){let r=i.lib.pbr(t,e,n,1,0,.222,{alphaTest:.269,side:ce,alphaToCoverage:!0});return dn(r,o=>{o.uniforms.amplitude={value:s},o.uniforms.windTime=i.u.time,o.uniforms.lightDir=i.u.sun,o.uniforms.dusk=i.u.night,o.vertexShader=`uniform float windTime;uniform float amplitude;varying vec3 leafDir;
`+o.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      float bendPhase=windTime*1.38+instanceMatrix[3].x*.281+instanceMatrix[3].z*.078;
      float move=(sin(bendPhase+position.y*.43)+.38*sin(windTime*3.+position.y*2.+position.x));
      transformed.x+=move*min(1.,max(0.,position.y)*.59)*amplitude;
      leafDir=normalize(mat3(instanceMatrix)*normal);
    `),o.fragmentShader=`uniform vec3 lightDir;uniform float dusk;varying vec3 leafDir;
`+o.fragmentShader.replace("#include <opaque_fragment>",`
      vec3 eye=normalize(vViewPosition);
      float back=pow(max(0.,dot(-eye,mat3(viewMatrix)*lightDir)),3.);
      float transmission=.18+.82*abs(dot(leafDir,lightDir));
      outgoingLight+=diffuseColor.rgb*vec3(2.75,1.73,.61)*(.149+back*transmission*1.21)*(1.-dusk*.963);
      #include <opaque_fragment>
    `)},"translucent-botanical"),r.envMapIntensity=.28,r.roughness=1.32,r.userData.transmission=!0,r}function Kr(i,t,e=.28){let n=i.attributes.normal,s=ie(),r=i.attributes.position;for(let o=0;o<n.count;o++)s.fromBufferAttribute(r,o).sub(t),s.y+=e,s.normalize(),n.setXYZ(o,s.x,s.y,s.z);return i}function sd(i){let t=i.pipe,{lib:e}=t,n=Ae(14),s=e.pbr("Palm fibres","palm",12627343,.98,0,.97),r=Ai(t,"Date palm","Foliage008",11782273,.128),o=Ai(t,"Marram","DuneGrass",16045201,.085),a=Ai(t,"Lentisk","Spray",7436377,.043),l=[],c=[],u=8.45,h=m=>ie(-.71*m*m,u*m,.55*Math.sin(m*2.7));l.push(on(10,27,(m,p)=>{let y=m*jr,M=.168+.135*(1-p)**5+.103*p**10+.023*Math.sin(56*p),_=h(p);return[_.x+M*Math.sin(y),_.y-.21*(1-p),_.z+M*Math.cos(y),m,7*p]}));let d=h(1);for(let m=0;m<23;m++){let p=m*2.39997,y=1-m/23,M=3.04+n()*1.21,_=ie(Math.sin(p),0,Math.cos(p)),S=ie(-_.z,0,_.x),v=A=>d.clone().addScaledVector(_,A*M*(1-.54*y**3)).add(ie(0,(.68+3.6*y)*A-(1-y*.54)*2.83*A*A,0)),w=v(.09);l.push(Gn(v(-.08).toArray(),w.toArray(),.078,.095,6));for(let A=0;A<6;A++)l.push(Gn(v(A/6).toArray(),v((A+1)/6).toArray(),.048-A*.006,.042-A*.006,4));for(let A=0;A<22;A++)for(let b of[-1,1]){let T=.071+A*.0414+.016*n(),C=v(T),I=(.546+.424*Math.sin(id*T))*(1-.56*T**3)*(.89+n()*.23),L=.18+.37*n()+.29*(1-y),D=on(2,1,(O,N)=>{let G=C.clone().addScaledVector(S,b*I*O*.86).addScaledVector(_,.506*I*O+(N-.5)*.651);return G.y+=I*(.152*O-O*O*L)+.056*N,[...G.toArray(),O,.998-N*.168]},b>0);c.push(Kr(D,ie(d.x,u-.72,d.z),.33))}}i.define("Date palm",[[Ve(l),s],[Ve(c),r]],"canopy");let f=[];for(let m=0;m<3;m++){let p=m*id/3,y=.54+.31*n();f.push(Kr(on(1,1,(M,_)=>{let S=(M-.5)*1.09;return[S*Math.cos(p),_*y,S*Math.sin(p),M,_]}),ie(0,-.2,0)))}i.define("Beach grass",[[Ve(f),o,!1]],"cover");let g=[],x=[];for(let m=0;m<7;m++){let p=n()*jr,y=.48+.41*n(),M=.12+n()*.64,_=ie(Math.sin(p)*M,y,Math.cos(p)*M);x.push(Gn([0,-.094,0],_.toArray(),.017,.005,4));for(let S=0;S<3;S++){let v=S*2.39+p,w=.731+.39*n(),A=_.clone().multiplyScalar(.55+.245*S),b=on(1,1,(T,C)=>{let I=(T-.5)*w*1.22,L=(C-.5)*w*.55;return[A.x+I*Math.cos(v)+L*Math.sin(v),A.y+(C-.5)*w*1.15,A.z-I*Math.sin(v)+L*Math.cos(v),T,C]});g.push(Kr(b,ie(0,.344,0)))}}i.define("Lentisk",[[Ve(x),s,!1],[Ve(g),a]],"shrub")}var id=Math.PI;function rd(i){let{w:t}=i.pipe,e=Ae(383),{r:n}=t;for(let s=-53;s<n.z2-18;s+=8+e()*13){let r=e()>.54?-1:1;for(let o=0;o<(e()>.72?2:1);o++){let a=s+3.7*o;if(Math.abs(a-10)<7)continue;let l=t.ground(a,r*(11+e()*5.1+2.8*o));i.plant("Date palm",l,.776+.646*e(),e()*jr,.63)}}for(let s=0;s<59;s++){let r=e()*(n.z2+30)-24;i.plant("Date palm",t.ground(r,22+e()*49),.61+.98*e(),e()*jr,.69)}for(let s=0;s<340;s++){let r=e()*(n.z2+81)-66,o=e()>.81?-11-e()*6:9.9+e()**1.6*68,a=.64+e()*.82;for(let l=0;l<2+e()*4;l++)i.plant("Lentisk",t.ground(r+e()*4,o+e()*3),a*(.7+e()*.76))}for(let s=0;s<1020;s++){let r=e()*(n.z2+58)-53,o=e()<.5?-1:1,a=o*(6.84+e()**1.6*19);for(let l=0;l<4;l++)i.plant("Beach grass",t.ground(r+e()*2,a+o*e()*2),.461+e()*.81)}}var x1=Math.PI;function _1(i){let t=i.lib.pbr,e=(g,x,m=.69,p=.36)=>{let y=t(g,"hide",x,m,p,.047,{side:ce});return y.color.multiplyScalar(2.56),y},n=t("Coastal masonry","stone",15986403,1,0,1.02,{side:ce});n.color.multiplyScalar(1.18);let s=t("Limestone header","curb",14277344,.98,0,.6,{side:ce}),r=e("Enamel teal",730160),o=e("Galvanized steel",10857133,.54,.66),a=e("Vermilion",15937804,.88,.09),l=e("Ivory print",16577241,.88,.12),c=t("Untreated timber","planks",16773596,.89,0,.69,{side:ce}),u=t("Rubber cap","rubber"),h=pn("Luminaire",16771245,1.31),d=pn("Gantry letters",16774109,1.72),f=pn("Reflective amber",16750601,1.26);return{paint:e,stone:n,cap:s,iron:r,rail:o,orange:a,cream:l,wood:c,rubber:u,glass:h,bright:d,marker:f}}function ke(i,t,e,n={}){let s={...t,id:e+i.props.length,kind:e,...n};return i.props.push(s),s}function pl(i,t,e,n=.18){let s=ke(i,t,e,{rigid:!0,radius:n});return i.obstacles.push(s),s}var Q=(i,t,e=0,n=0)=>[i.x+i.rx*t-i.rz*n,i.y+e,i.z+i.rz*t+i.rx*n];function se(i,t,e,n,s,r,o,a,l,c=0){return i.box(t,...Q(e,n,s,r),o,a,l,c,[0,-e.h,0])}function qn(i,t,e,n,s,r,o,a=2,l=1.75){let c=Math.ceil((s-n)/l),u=[];for(let h=0;h<=c;h++){let d=K(n,s,h/c),f=i.r.pose(d).w;u.push(o.map(([g,x,m])=>{let p=i.ground(d,r*(f+g));return[p.x,p.y+x,p.z,d/a,m]}))}for(let h=0;h<o.length-1;h++)t.patch(e,c,1,(d,f,g,x)=>u[g][h+x],r<0)}var v1={A:"064086 2464",B:"060070818372037475768606",C:"8170100105167685",D:"06006081856606",E:"80000686 0353",F:"800006 0353",G:"8101700606868343",H:"0006 8086 0383",I:"000680 8606",L:"000686",M:"0600438086",N:"06008680",O:"107081857616050110",P:"06007081827303",R:"06007081827303 4386",S:"81100102137384857606",T:"0080 4046",U:"000516768580",V:"004680",X:"0086 0680",Z:"00800686","'":"3022"};function fh(i,t,e,n,s,r,o,a,l=.68){let c=a*l*1.36;for(let[u,h]of[...n].entries()){let d=v1[h];if(d)for(let f of d.split(" ")){let g;for(let x=0;x+1<f.length;x+=2){let m=+f[x]/8-.5,p=.5-f[x+1]/6,y=Q(e,s+c*(u-(n.length-1)/2)+m*a*l,r+p*a,o);g&&i.beam(t,g,y,.055*a,.055*a,6),g=y}}}}function y1(i,t){let{w:e}=i,n=e.ground(e.r.cfg.finish),s=new ae,r=qt(i.scene,"Grid arch");ke(e,n,"gantry");for(let o of[-1,1]){let a=e.ground(n.s,9.68*o);pl(e,a,"mast",.55),se(s,t.cap,a,0,.383,0,1.18,1.23,1.58,.062);for(let l of[-1,1]){for(let c of[-.347,.347])s.beam(t.iron,Q(a,c,.25,l*.48),Q(a,c,7.4,l*.48),.091,.091,8);for(let c=0;c<8;c++){let u=(c%2?1:-1)*.345;s.beam(t.rail,Q(a,u,.79+.81*c,l*.48),Q(a,-u,.79+.81*(c+1),l*.48),.043)}s.beam(t.iron,Q(a,0,3.64,l*.44),Q(n,o*6.35,6.37,l*.44),.092),se(s,t.orange,a,0,2.7,l*.525,.696,3.68,.082,.03);for(let c=0;c<4;c++)se(s,t.cream,a,0,1.33+.88*c,l*.579,.713,.115,.037)}}for(let o of[-1,1]){for(let a of[5.81,7.25])s.beam(t.iron,Q(n,-10.22,a,o*.522),Q(n,10.22,a,o*.522),.113);for(let a=0;a<22;a++){let l=(a-11)*.927;s.beam(t.rail,Q(n,l,5.86,o*.512),Q(n,l+.91,7.26,o*.512),.049)}se(s,t.iron,n,0,6.552,o*.599,15.6,1.48,.12,.053),se(s,t.orange,n,0,5.835,o*.632,15.7,.137,.184);for(let a of[-1,1]){se(s,t.orange,n,a*6.19,6.584,o*.68,3.18,1.349,.092);for(let l=0;l<5;l++){let c=a*(5.08+l*.52);s.beam(t.cream,Q(n,c-.26,5.989,o*.743),Q(n,c+.26,7.175,o*.743),.093)}for(let l=0;l<3;l++)se(s,t.iron,n,a*(6.35+l*.67),7.664,o*.412,.604,.466,.31,.047),se(s,t.glass,n,a*(6.35+l*.67),7.666,o*.594,.536,.344,.034)}}fh(s,t.bright,n,"CALA D'ORO",0,6.61,.694,.851),se(s,t.iron,n,0,5.48,0,3.51,.615,.585,.06);for(let o=0;o<5;o++)s.beam(t.rubber,Q(n,(o-2)*.64,5.484,.25),Q(n,(o-2)*.64,5.484,.488),.236),s.beam(t.marker,Q(n,(o-2)*.64,5.484,.488),Q(n,(o-2)*.64,5.484,.508),.183);s.build(r,"Grid"),i.lamps??=[];for(let o of[-1,1])i.lamps.push({...n,x:n.x+o*6,y:n.y+7.61,type:"grid"})}function M1(i,t,e,n,s){i.beam(t.rail,Q(e,0,-.25),Q(e,0,5.16),.046,.028),i.ball(t.rail,...Q(e,0,5.16),.054,.054,.054,8);let o=(a,l)=>{let c=n*(.13+.91*a*(1-.37*l*l));return[...Q(e,c,5.16-3.82+l*(3.76-.274*a**3),.268*Math.sin(l*5+a*1.472)*a+.312*a),a,l]};i.patch(s?t.orange:t.iron,5,12,o,n>0);for(let a=0;a<3;a++){let l=u=>o(.097+.79*u,.42+.117*a+.112*u),c=Array.from({length:6},(u,h)=>l(h/5));i.tube(t.cream,c,.049,5,8)}}function b1(i,t){let e=i.w,n=e.r,s=Ae(2382),r=qt(i.scene,"Waterfront");for(let o=-68;o<n.z2;o+=74){let a=Math.min(n.z2,o+74),l=new ae;qn(e,l,t.stone,o,a,-1,[[1.22,-.31,0],[1.22,.52,.56],[1.664,.52,.89],[1.664,-.52,0]],1.9),qn(e,l,t.cap,o,a,-1,[[1.185,.49,0],[1.185,.624,.15],[1.729,.624,.75],[1.729,.491,.89]],1.44);for(let h=o;h<a;h+=3.46){let d=e.ground(h,-n.pose(h).w-1.435);se(l,t.cap,d,0,.27,0,.526,.917,.39),se(l,t.stone,d,0,.764,0,.573,.116,.466),se(l,t.marker,d,.265,.533,0,.023,.16,.084),ke(e,d,"wall post")}let c=Math.ceil((a-o)/17);for(let h=0;h<c;h++){let d=K(o,a,(h+.34)/c);for(let f of[-1,1]){let g=e.ground(d,f*(n.pose(d).w+(f<0?1.43:3.54)));d<145&&Math.abs(d-10)>3.6&&(M1(l,t,g,f,h%2),ke(e,g,"race flag"))}}for(let h of[-1,1]){let d;for(let f=o;f<a;f+=h<0?.668:1.68){let g=n.pose(f).w+(h<0?9+.072*(f%47)+1.19*Math.sin(f*.176):2.8),x=e.ground(f,g*h),m=.817+s()*.27;if(h<0&&Math.sin(f*.094)<-.371){d=null;continue}if(l.beam(t.wood,Q(x,0,-.21),Q(x,(s()-.5)*.126,m),.069,.046,5),d)for(let p of[.294,.71])l.beam(h>0?t.wood:t.iron,Q(x,0,p),Q(d,0,p),h>0?.062:.012);d=x,ke(e,x,"dune fence")}}let u;for(let h=o;h<=a+.05;h+=(a-o)/2){let d=e.ground(h,n.pose(h).w+5.41);if(h<a-.01||a===n.z2){pl(e,d,"service pole",.26),l.beam(t.wood,Q(d,0,-.41),Q(d,0,8.72),.151,.103),se(l,t.wood,d,0,8.213,0,2.43,.17,.18);for(let f of[-1,1])l.beam(t.rail,Q(d,0,7.34),Q(d,f*.786,8.16),.032),l.beam(t.cream,Q(d,f*.983,8.28),Q(d,f*.983,8.51),.087)}if(u)for(let f of[-1,1]){let g=Q(u,f*.983,8.488),x=Q(d,f*.983,8.488);l.tube(t.iron,Array.from({length:7},(m,p)=>[K(g[0],x[0],p/6),K(g[1],x[1],p/6)-.85*Math.sin(x1*p/6),K(g[2],x[2],p/6)]),.016,4,10)}u=d}l.build(r,"Coast "+o)}}function od(i){i.palette=_1(i),y1(i,i.palette),b1(i,i.palette)}var S1=Math.PI,ad=S1*2;function ld(i){let t=i.pipe,e=Ae(1715),s=t.lib.pbr("Maritime bark","pine",13414809,1,0,.92),r=Ai(t,"Canopy","Spray",8557402,.13),o=Ai(t,"Umbrella pine","Needles",8623475,.121),a=Ai(t,"Cypress sprays","Needles",6584422,.113),l=Ai(t,"Olive silver","Spray",10990747,.104);function c(u,h,d,f,g,x=0,m=.67){for(let p=0;p<g;p++){let y=p*2.39996+x,M=e()*ad,_=m*(.5+.69*e()),S=d*(.13+e()*.46),v=d*(.739+e()*.547),w=f*(.68+e()*.73),A=h.clone().add(ie(Math.sin(y)*S,(e()-.45)*f*.78,Math.cos(y)*S)),b=on(1,1,(T,C)=>{let I=(T-.5)*v,L=(C-.5)*w*(1-_)*1.4;return[A.x+I*Math.cos(M)+L*Math.sin(M),A.y+(C-.5)*w*_+(.5-T)*.26*v*Math.sin(M*3),A.z-I*Math.sin(M)+L*Math.cos(M),T,C]});u.push(Kr(b,h,.36))}}for(let[u,h,d]of[["Stone pine",9.8,o],["Olive",5.43,l],["Cypress",10.91,a],["Aleppo pine",11.7,r]]){let f=u==="Olive",g=u==="Cypress",x=u==="Stone pine",m=[],p=[],y=S=>ie(.374*Math.sin(S*3.69)+(f?.353:0)*S*S,S*h,.283*Math.sin(S*5.18)),M=-.112;for(let S=1;S<=6;S++){let v=S/6,w=f?.468:g?.204:.315,A=Gn(y(M).toArray(),y(v).toArray(),Math.max(.035,w*(1-M)),Math.max(.03,w*(1-v)),8);m.push(A),M=v}let _=g?26:x||f?14:19;for(let S=0;S<_;S++){let v=S/_,w=S*2.39996,A=ie(Math.sin(w),0,Math.cos(w)),b=g?.118+v*.849:x?.46+v*.483:f?.209+v*.548:.215+v*.743,T=g?.823*(1-.77*v*v):f?2.31-.6*v:x?3.76*(1-.53*v):3.19*(1-.68*v),C=y(b),I=C.clone().addScaledVector(A,T*(.438+e()*.143));I.y+=g?.19:f?.783:1.13;let L=C.clone().addScaledVector(A,T*(e()*.28+.774));if(L.y=g?I.y+.48:x?h*(.857+.208*v)+.27*e():f?h*(.617+.36*v)+e()*.77:C.y+.62+e()*.91,m.push(Gn(C.toArray(),I.toArray(),g?.042:.098,g?.034:.072,5),Gn(I.toArray(),L.toArray(),.067,.027,5)),!g){let O=L.clone().add(ie(.65*Math.sin(w+1.84),.364,.769*Math.cos(w+1.84)));m.push(Gn(I.toArray(),O.toArray(),.046,.015,4)),c(p,O,f?1.76:2.31,1.35,4,w)}let D=g?1.65-.721*v:f?2.213:x?3.443:3.183-.981*v;c(p,L,D,g?2.94-1.134*v:f?2.71:x?2.75:2.31,g?6:f?11:12,w,g?1:x?.56:.79)}c(p,y(1),g?.62:2.59,g?1.836:2.253,13,0,g?1:.89),i.define(u,[[Ve(m),s],[Ve(p),d]],"canopy")}}function cd(i){let{w:t}=i.pipe,{r:e}=t,n=Ae(54);for(let s=0;s<1410;s++){let r=K(e.z4+3,e.length-58,n()),o=n()<.5?1:-1,a=10.34+Math.pow(n(),1.441)*82;if(Math.abs(r-e.bridge)<e.span*.54&&a<25)continue;let l=t.ground(r,a*o),c=n(),u=c<.37?"Stone pine":c<.614?"Aleppo pine":c<.83?"Olive":c<.97?"Cypress":"Date palm";i.plant(u,l,.64+n()*.634,n()*ad,.51)}for(let s=0;s<1020;s++){let r=K(e.z4-6,e.length-61,n()),o=n()<.5?1:-1,a=o*(7.16+n()**2*30.1);if(!(Math.abs(r-e.bridge)<e.span*.52&&Math.abs(a)<11))for(let l=0;l<5;l++){let c=t.ground(r+n()*5.1,a+o*n()*4);i.plant("Lentisk",c,.85+n()*1.06)}}for(let s=0;s<3166;s++){let r=K(e.z4,e.length-64,n()),o=n()<.5?1:-1,a=o*(5.942+n()**2*8.61);if(!(Math.abs(r-e.bridge)<e.span*.57))for(let l=0;l<4;l++)i.plant("Beach grass",t.ground(r+n()*2.719,a+o*n()*.951),.462+n()*.72)}for(let s=0;s<263;s++){let r=K(e.z2-38,e.z3,n()),o=t.ground(r,9.73+n()**1.3*48);o.y<5||Math.abs(t.ray(o.x+.3,o.z)-t.ray(o.x-.3,o.z))>.75||i.plant(n()<.5?"Cypress":n()<.64?"Olive":"Stone pine",o,.62+n()*.643)}}function ml(i,t,e,n,s,r){let o=(n+s)*.5,a=i.limit(o,r)-i.r.pose(o).w,l=a-.012;qn(i,t,e.rail,n,s,r,[[l+.088,.366,0],[l,.41,.16],[l,.47,.27],[l+.073,.532,.41],[l,.591,.56],[l,.649,.79],[l+.066,.702,1]],3.4),qn(i,t,e.rail,n,s,r,[[l+.111,.778,0],[l+.04,.781,.26],[l+.041,.856,.51],[l+.11,.857,.78],[l+.113,.779,1]],2.71);let c=Math.ceil((s-n)/3.67);for(let u=0;u<c;u++){let h=K(n,s,u/c),d=i.ground(h,r*(i.r.pose(h).w+a+.127));ke(i,d,"crash barrier"),se(t,e.cap,d,0,-.067,0,.243,.553,.304),se(t,e.iron,d,0,.48,0,.085,.766,.107),u%3===0&&se(t,e.marker,d,-.095*r,.686,.046,.064,.123,.072)}}function hd(i,t,e,n,s){let r=i.ground(n,(i.r.pose(n).w+3.46)*s);if(!(r.y<.8)){r={...r,h:r.h+s*.32,rx:Math.cos(r.h+s*.32),rz:Math.sin(r.h+s*.32)},pl(i,r,"bend board",.102),t.beam(e.rail,Q(r,0,-.214),Q(r,0,2.39),.041),se(t,e.cream,r,0,1.942,0,1.039,1.18,.081),se(t,e.iron,r,0,1.942,.055,.965,1.113,.036);for(let o of[-1,1])t.patch(e.marker,1,1,(a,l)=>Q(r,(a*.312+l*.393-.34)*s,1.94+l*o*.506,.082),o*s<0)}}function ud(i,t){let{w:e,scene:n,lib:s,palette:r}=i,o=e.r,a=Ae(19311),l=qt(n,"Capo alto"),c=Ae(97523),u=s.pbr("Cliff scree","limestone",16445916,1,0,.93);u.color.multiplyScalar(1.91);for(let h=o.z2;h<o.z3;h+=92){let d=Math.min(h+92,o.z3),f=new ae,g=[];ml(e,f,r,h,d,-1),h<o.z3-54&&ml(e,f,r,h,d,1);for(let x=h+2;x<d;x+=3.8){if(Math.abs(o.pose(x).k)>.012&&Math.floor(x/4)%3===0&&hd(e,f,r,x,-Math.sign(o.pose(x).k)),a()<.28){let m=e.ground(x,-o.pose(x).w-1.08);se(f,r.cream,m,0,.5,0,.174,1.051,.21),se(f,r.iron,m,0,.872,0,.181,.173,.225),se(f,r.marker,m,0,.872,.135,.103,.082,.037),ke(e,m,"distance post")}for(let m=0;m<3;m++){let p=.23+a()**1.7*3.33,y=a()<.82?1:-1,M=o.pose(x).w+3.32+p*1.53+a()**1.32*18,_=e.ground(x+a()*3,y*M);if(_.y<.31||y<0&&M>12.5)continue;let S={..._,id:"capo"+e.obstacles.length,kind:"rock",rigid:!0,radius:p*1.48};Wn(o,S)<3.01||(e.obstacles.push(S),g.push(qs(_,p,p*(.68+.72*a()),a,1)))}if(x<o.z3-14)for(let m=0;m<7;m++){let p=e.ground(x+a()*3.3,o.pose(x).w+.61+a()*3.56),y=.041+a()**2*.262;g.push(qs(p,y,y*.671,a,.74))}}if(h<o.knots[12])for(let x=Math.max(h,o.knots[8]-23);x<d;x+=2.25+3.67*c()){let m=1.43+c()**.83*4.36,p=o.pose(x),y=4+m*1.56+c()*10.61,M=e.ground(x,-p.w-y);if(M.y<-1.5||M.y>p.y-1.62)continue;let _={...M,id:"spur"+e.obstacles.length,kind:"rock",rigid:!0,radius:m*1.54};if(Wn(o,_)<3.12)continue;let S=Math.min(m*2.16,p.y-M.y);e.obstacles.push(_),g.push(qs(M,m,S,c,.739+c()*.35))}g.length&&ve(l,Ve(g),u,"Scree "+h),f.build(l,"Parapet "+h)}for(let h=0;h<1880;h++){let d=K(o.z2,o.z3-8,a()),f=a()<.7?1:-1;t.plant("Beach grass",e.ground(d,f*(6.126+a()**1.6*9.1)),.31+a()*.543),h%2===0&&t.plant("Lentisk",e.ground(d,f*(8.83+a()**1.47*21.55)),.64+.98*a())}}function fd(i){let{w:t,scene:e,palette:n}=i,s=t.r,r=qt(e,"Descent"),{span:o,bridge:a}=s,l=new ae,c=a-o/2,u=a+o/2,h=n.paint("Adriatic bridge blue",4611682,.68,.65);for(let d of[-1,1]){let f=function(x,m=0){let p=K(c,u,x),y=t.ground(p,d*(s.pose(p).w+1.258));return Q(y,0,4*x*(1-x)*12.45+.012+m)};ml(t,l,n,c-6,u+6,d),qn(t,l,n.stone,c-2,u+2,d,[[.15,-1.245,0],[1.45,-1.245,.56],[1.45,-.012,1],[.31,-.012,1.2]],2.56,1.12),qn(t,l,n.cap,c-2,u+2,d,[[1.593,-.34,0],[1.594,-.012,.25],[1.243,-.012,.51]],1.97);let g=Array.from({length:31},(x,m)=>f(m/30));l.tube(h,g,.314,8,48);for(let x of[0,1]){let m=x?u:c,p=t.ground(m,d*6.73);se(l,n.stone,p,0,-3.7,0,1.82,8.92,4.12),se(l,n.cap,p,0,.81,0,1.92,.29,4.37);let y=t.ground(m,d*6.69);se(l,n.stone,y,0,.835,0,1.52,3.33,1.834),se(l,n.cap,y,0,2.525,0,1.72,.24,2.043),se(l,n.glass,y,0,2.74,0,.79,.28,.892),ke(t,y,"bridge abutment")}for(let x=1;x<20;x++){let m=x/20,p=K(c,u,m),y=t.ground(p,d*(s.pose(p).w+1.258));if(l.beam(n.rail,Q(y,0,-.42),f(m),.045),l.beam(h,Q(y,0,-.473),Q(y,0,.59),.108),l.beam(n.rail,Q(y,0,-1),Q(y,-d*7,-1),.235),x%2===0&&d===1&&x>=4&&x<=16){let M=f(m),_=t.ground(p,-(s.pose(p).w+1.258));if(l.beam(h,M,Q(_,0,4*m*(1-m)*12.45),.143),x<16){let S=m+.1,v=t.ground(K(c,u,S),-6.958);l.beam(n.rail,M,Q(v,0,4*S*(1-S)*12.45),.082)}}}}l.build(r,"Viaduct");for(let[d,f]of[[s.z4,c-6],[u+6,s.length-68]])for(let g=d;g<f;g+=82){let x=new ae,m=Math.min(f,g+82);ml(t,x,n,g,m,-1);let p;for(let y=g;y<=m;y+=2.15){let M=t.ground(y,s.pose(y).w+2.759);if(x.beam(n.wood,Q(M,0,-.35),Q(M,0,.816),.117,.081,5),p)for(let _ of[.347,.702])x.beam(n.wood,Q(M,0,_),Q(p,0,_),.068);Math.abs(s.pose(y).k)>.012&&Math.floor(y/2)%6===0&&hd(t,x,n,y,-Math.sign(s.pose(y).k)),p=M,ke(t,M,"split rail")}x.build(r,"Forest guard "+g)}}var fi=Math.PI,dh=["Casa","Osteria","Loggia","Villa","Palazzo","Bottega"],dd=[16767409,15837804,16773082,12898754,15243390,12048350,16170622,16770477,15855843,15365200,16774619],pd=[1463130,2705988,3691633,3235673,8993833,4813173],xl=(i,t)=>({...i,h:i.h+t,rx:Math.cos(i.h+t),rz:Math.sin(i.h+t)});function Qr(i,t,e,n){let[s,r,o]=Q(i,t,e,n);return{...i,x:s,y:r,z:o}}var gl=class{constructor(){this.batches=new Map}quad(t,e,n,s,r=1,o=1,a=1){this.batches.has(t)||this.batches.set(t,{positions:[],uv:[],color:[],index:[]});let l=this.batches.get(t),c=l.positions.length/3,u=new Ft(e),h=u.r,d=u.g,f=u.b;for(let[g,[x,m,p]]of s.entries()){l.positions.push(n.x+n.rx*x-n.rz*p,n.y+m,n.z+n.rz*x+n.rx*p);let y=Tt(m*1.04,.39,1);l.color.push(h*y,d*y,f*y),l.uv.push((g===1||g===2?r:0)/a,(g>=2?o:0)/a)}l.index.push(c,c+1,c+2,c,c+2,c+3)}box(t,e,n,s,r,o,a,l,c,u=2.625,h=6){let d=s-a/2,f=s+a/2,g=r-l/2,x=r+l/2,m=o-c/2,p=o+c/2;this.quad(t,e,n,[[d,g,p],[f,g,p],[f,x,p],[d,x,p]],a,l,u),h!==1&&(this.quad(t,e,n,[[f,g,p],[f,g,m],[f,x,m],[f,x,p]],c,l,u),this.quad(t,e,n,[[d,g,m],[d,g,p],[d,x,p],[d,x,m]],c,l,u),this.quad(t,e,n,[[d,x,p],[f,x,p],[f,x,m],[d,x,m]],a,c,u),h!==4&&(this.quad(t,e,n,[[f,g,m],[d,g,m],[d,x,m],[f,x,m]],a,l,u),this.quad(t,e,n,[[d,g,m],[f,g,m],[f,g,p],[d,g,p]],a,c,u)))}finish(t,e){for(let[n,s]of this.batches){let r=new de;r.setAttribute("position",new Jt(s.positions,3)),r.setAttribute("color",new Jt(s.color,3)),r.setAttribute("uv",new Jt(s.uv,2)),r.setIndex(s.index),r.computeVertexNormals(),r.computeBoundingSphere();let o=ve(t,r,n,e+" "+n.name);n.userData.windows&&(o.castShadow=!1)}}};function w1(i){let t=i.lib.pbr,e={vertexColors:!0,side:ce},n=t("Limewash","stucco",16777215,1,0,.545,e);n.color.multiplyScalar(2.16);let s=t("Coursed stone","facade",16777215,1,0,1,e);s.color.multiplyScalar(1.77);let r=t("Barrel tiles","roof",16777215,.93,0,.91,e);r.color.multiplyScalar(1.84);let o=t("Window surrounds","curb",16777215,.93,0,.51,e);o.color.multiplyScalar(2.91);let a=t("Shutters","planks",16777215,.91,0,.24,e);a.color.multiplyScalar(3.56);let l=t("Amber rooms","hide",6456215,.36,.41,.01,e);return l.userData.windows=!0,dn(l,c=>{c.uniforms.dusk=i.u.night,c.fragmentShader=`uniform float dusk;
`+c.fragmentShader.replace("#include <opaque_fragment>",`
    outgoingLight=mix(outgoingLight*.46+vec3(.009,.013,.018),vColor.rgb*vec3(2.4,1.43,.516),dusk);
    #include <opaque_fragment>
    `)},"window glow"),{plaster:n,facade:s,tile:r,wood:a,trim:o,glass:l}}function md(i,t,e,n,s,r,o,a){let l={...xl(t,e*fi/2),id:"unit-"+a,rigid:!0,kind:"building",radius:0,foundation:!0,archetype:r,tier:o,side:e,hx:n/2+.342,hz:s/2+.35,front:n,depth:s};if(!Number.isFinite(t.y)||t.y<2||Wn(i.r,l)<3.13||i.buildings.some(d=>Jc(d,l,.12)))return null;let c=-1/0,u=1/0,h=-1/0;for(let d=0;d<=5;d++)for(let f=0;f<=5;f++){let g=Qr(l,n*(d/5-.5),0,s*(f/5-.5)),x=i.ray(g.x,g.z);c=Math.max(c,x),u=Math.min(u,x),f===5&&(h=Math.max(h,x))}return!Number.isFinite(u)||c-u>8.5?null:(l.y=Math.max(h+.17,c-.16),l.low=u-.295,i.obstacles.push(l),i.buildings.push(l),l)}var en=16050134;function gd(i,t,e,n,s,r,o){let{front:a,depth:l}=e,c=a/2+.316,u=l/2+.363,h=.222*l,d=s+.144;i.box(n.trim,14929327,e,0,d-.097,0,a+.38,.246,l+.46),i.box(n.trim,15391686,e,0,d+.036,0,a+.622,.136,l+.666);for(let g of[-1,1]){let x=[[-c,d,g*u],[c,d,g*u],[c,d+h,0],[-c,d+h,0]];g<0&&x.reverse(),i.quad(n.tile,r,e,x,a,u*1.094,2.58);let m=xl(Qr(e,g*a/2,0,0),-g*fi/2);if(i.quad(n.plaster,16177852,m,[[-l/2,d,0],[l/2,d,0],[0,d+h,0],[0,d+h,0]],l,h,3),o){for(let p=-c+.1;p<c;p+=.533)i.box(n.wood,10252618,e,p,s-.136,g*(l/2+.124),.117,.178,.32);t.beam(n.cap||n.common.cap,Q(e,c*g,d,u),Q(e,c*g,d+h,0),.069,.069,5),t.beam(n.common.cap,Q(e,c*g,d,-u),Q(e,c*g,d+h,0),.069,.069,5)}}i.box(n.tile,r,e,0,d+h,.012,2*c,.166,.198);let f=a*.341;i.box(n.facade,14926491,e,f,d+h*.61,-.84,.76,h+.793,.58),i.box(n.trim,en,e,f,d+h*1.11+.432,-.84,.922,.19,.734),i.box(n.wood,3943715,e,f,d+h*1.11+.54,-.84,.576,.083,.34)}function T1(i,t,e,n,s){let r=n.front,o=n.depth,a=dh.indexOf(n.archetype),l=n.tier===0,c=a===1||a===5,u=a===4,h=u||a===2||s()>.68?3:2,d=h*3.076,f=dd[Math.floor(s()*dd.length)],g=pd[Math.floor(s()*pd.length)],x=a===3||a===0&&s()>.5?e.facade:e.plaster;n.stories=h;let m=x===e.facade?15059634:f;i.box(e.facade,14272167,n,0,(n.low-n.y)/2-.05,0,r+.175,n.y-n.low+.11,o+.197);let p=.203;i.box(x,m,n,0,d/2,-p*.51,r-.01,d,o-p),i.box(e.trim,en,n,0,.105,0,r+.19,.21,o+.24);for(let w of[-1,1])i.box(e.trim,en,n,w*(r*.5-.162),d/2,o/2-.026,.298,d,.207);(u||a===2)&&i.box(e.trim,en,n,0,3.09,0,r+.249,.189,o+.243);let y=Math.max(2,Math.round(r/3.178)),M=Math.floor(s()*y),_=(r-.722)/y,S=o/2,v=(w,A,b,T,C,I,L,D,O=4)=>i.box(w,A,n,b,T,S+C,I,L,D,2.06,O);for(let w=0;w<h;w++){let A=w*3.076;for(let b=0;b<y;b++){let T=_*(b-(y-1)*.5),C=w===0&&b===M,I=C?.01:A+(w===0&&c?.44:.835),L=A+(C?2.308:2.391),D=C?1.24:w===0&&c?_-.46:u?1.31:1.046,O=L-I,N=(L+I)/2;I>A&&v(x,m,T,(A+I)/2,-.097,_,I-A,.194),v(x,m,T,(L+A+3.076)/2,-.097,_,A+3.076-L,.194);for(let G of[-1,1])v(x,m,T+G*(_+D)/4,N,-.097,(_-D)/2,O,.194),v(e.trim,en,T+G*(D*.5+.035),N,.006,.117,O+.177,.117);if(v(e.trim,en,T,L+.073,.034,D+.273,.142,.228),C){v(e.wood,g,T,N,-.116,D,O,.09);for(let it of[-1,1])v(e.trim,9925454,T+it*.275,N-.13,-.048,.453,1.577,.048),v(e.wood,g,T+it*.275,N-.13,-.017,.375,1.459,.041),v(e.glass,16763277,T+it*.266,2.089,-.067,.411,.27,.038,1);v(e.trim,14790229,T-.074,.954,.025,.083,.135,.071);let G=Qr(n,T,0,S+.577),V=A1(n,G),q=Math.max(.152,n.y-V),Z=Math.ceil(q/.186);for(let it=0;it<Z;it++)v(e.trim,13022363,T,-q*.5-it*q/Z,.154+it*.186,D+.466,q+.04,.422);n.door={x:G.x,y:n.y,z:G.z}}else{let V=s()>.49?[16767393,13021329,16757598,9861992][Math.floor(s()*4)]:1580585;if(v(e.glass,V,T,N,-.111,D,O,.088,1),v(e.wood,14735285,T,N,-.035,.053,O,.091),v(e.wood,15261903,T,N+.12,-.022,D,.056,.096),v(e.trim,en,T,I-.052,.049,D+.329,.124,.297),w||!c)for(let q of[-1,1]){let Z=Math.min(.409,(_-D)*.31),it=T+q*(D*.5+.172+Z*.5);if(v(e.wood,g,it,N,.069,Z,O+.034,.095),l)for(let xt=0;xt<6;xt++)v(e.wood,g,it,I+.132+xt*.234,.13,Z*.863,.041,.069,1)}if(w&&(a===2&&b%2===0||a===3&&b===0||a===4||s()<.13)){let q=D+.636;v(e.trim,en,T,I-.21,.388,q,.19,.916),v(e.wood,2700598,T,I+.526,.845,q,.064,.061);for(let Z=0;Z<=8;Z++)v(e.wood,1322292,T+q*(Z/8-.5),I+.187,.845,.035,.695,.036);for(let Z of[-1,1])v(e.wood,2569782,T+Z*q*.48,I+.526,.462,.05,.064,.791)}else if(!w&&l&&!c){v(e.tile,13465170,T,I+.046,.132,D*.83,.223,.35);for(let q=0;q<5;q++)t.ball(q%2?e.common.orange:e.common.cream,...Q(n,T+(q-2)*.148,I+.221,S+.13),.121,.098,.103,6)}}}}for(let w of[-1,1]){let A=xl(Qr(n,w*r*.5,0,0),-w*fi*.5);for(let b=0;b<h;b++)for(let T=0;T<3;T++){let C=(T-1)*o*.284,I=1.631+b*3.076;i.box(e.trim,en,A,C,I,.045,1.361,1.762,.116),i.box(e.glass,s()<.49?2106419:11833954,A,C,I,.112,1.143,1.568,.033,2,1),i.box(e.wood,g,A,C,I,.149,.062,1.626,.058,2,1),i.box(e.wood,g,A,C,I,.149,1.16,.062,.058,2,1)}l&&t.beam(e.common.iron,Q(n,w*(r/2-.15),-.12,S+.173),Q(n,w*(r/2-.15),d,S+.173),.046)}if(c){let w=Math.ceil(r/.478);for(let A=0;A<w;A++){let b=K(-.454*r,.454*r,A/w),T=b+.908*r/w,C=A%2?16773082:a===1?15483937:3630685;i.quad(e.plaster,C,n,[[b,2.399,S+1.52],[T,2.399,S+1.52],[T,2.834,S],[b,2.834,S]],.4,1.64),v(e.plaster,C,(b+T)/2,2.309,1.514,T-b,.204,.042,1)}v(e.wood,g,0,3.071,.212,r*.65,.587,.179),fh(t,e.common.cream,n,a===1?"PORTO":"CASA",0,3.069,S+.333,.383)}gd(i,t,n,e,d,[16772834,16233624,13733489][Math.floor(s()*3)],l)}function A1(i,t){return i.height(t.x,t.z)}function E1(i,t,e,n,s){let{front:r,depth:o}=n,a=10.44,l=o/2;i.box(e.facade,14794905,n,0,(n.low-n.y)/2,0,r+.26,n.y-n.low+.1,o+.21),i.box(e.plaster,16767897,n,0,a/2,0,r,a,o);for(let h of[-1,1])for(let d of[r/2-.42,2.87])i.box(e.trim,15252614,n,d*h,a*.5,l+.108,.529,a,.41),i.box(e.trim,en,n,d*h,.535,l+.203,.893,1.26,.71),i.box(e.trim,en,n,d*h,a-.243,l+.205,.886,.495,.69);i.box(e.wood,7883576,n,0,1.827,l+.11,3.24,3.651,.17);for(let h of[-1,1])i.box(e.trim,en,n,h*1.672,1.865,l+.266,.347,3.716,.324),i.box(e.wood,3941915,n,h*.753,1.595,l+.254,1.246,2.564,.129);for(let h=0;h<4;h++)i.box(e.trim,en,n,0,-.113-.12*h,l+.443+.446*h,5.1+h*.64,1.88,1.062);let c=Array.from({length:29},(h,d)=>Q(n,1.68*Math.cos(fi*d/28),3.691+1.68*Math.sin(fi*d/28),l+.36));t.tube(e.common.cap,c,.18,9,32),t.beam(e.common.iron,Q(n,0,3.672,l+.056),Q(n,0,3.672,l+.144),1.582,1.57,36),t.beam(e.common.iron,Q(n,0,7.643,l+.073),Q(n,0,7.643,l+.187),1.347,1.351,36);for(let h=0;h<12;h++){let d=fi*h/6;t.beam(e.common.cap,Q(n,0,7.643,l+.23),Q(n,1.361*Math.cos(d),7.643+1.36*Math.sin(d),l+.23),.054)}t.tube(e.common.cap,Array.from({length:25},(h,d)=>Q(n,1.37*Math.cos(d*fi/12),7.643+1.37*Math.sin(d*fi/12),l+.256)),.124,8,32),gd(i,t,n,e,a,15313802,!0);let u=Qr(n,-r/2+2.02,0,l-2);i.box(e.facade,16768705,u,0,8.195,0,4.178,16.39,4.23);for(let h of[10.481,15.86,16.344,21.279,21.64])i.box(e.trim,en,u,0,h,0,4.694,.314,4.735);for(let h of[-1,1])for(let d of[-1,1])i.box(e.plaster,16768426,u,h*1.739,18.794,d*1.739,.77,4.7,.77),i.box(e.trim,en,u,h*1.739,20.795,d*1.739,.914,.395,.914);t.beam(e.common.iron,Q(u,0,18.115),Q(u,0,20.158),1.024,.378,20),t.beam(e.common.glass,Q(u,0,17.926),Q(u,0,18.155),1.131,1.114,20);for(let h of[-1,1])t.beam(e.common.cream,Q(u,h*2.064,13.513,0),Q(u,h*2.174,13.513,0),1.124,1.124,30),t.beam(e.common.iron,Q(u,h*2.185,13.513,0),Q(u,h*2.185,14.37,.34),.07),t.beam(e.common.iron,Q(u,h*2.185,13.513,0),Q(u,h*2.185,13.333,-.65),.07);for(let h=0;h<4;h++){let d=xl(u,h*fi*.5);i.quad(e.tile,16700095,d,[[-2.374,21.793,2.374],[2.374,21.793,2.374],[0,27.111,0],[0,27.111,0]],4.75,5.77,2.55)}t.beam(e.common.rail,Q(u,0,26.924),Q(u,0,29.262),.096),t.beam(e.common.rail,Q(u,-.784,28.426),Q(u,.784,28.426),.096),s.lamps.push({...u,y:u.y+18.67,type:"tower"}),s.tower=u}function C1(i,t,e,n){let{w:s,palette:r}=i,o=s.r,a=i.lib.pbr("Setts","cobble",16777215,.922,0,.67,{side:ce});a.color.multiplyScalar(1.68);for(let c=o.z3-1;c<o.z4;c+=68){let u=new ae,h=Math.min(c+68,o.z4);for(let d of[-1,1]){qn(s,u,r.cap,c,h,d,[[.066,-.014,0],[.193,.028,.16],[.421,.031,.41],[.421,.009,.44]],1.533,1.1),qn(s,u,a,c,h,d,[[.399,.016,0],[1.38,.021,.41],[2.44,.069,.79],[3.83,.114,1.39]],2.338,1.048);for(let g=c+1.42;g<h;g+=3.987){let x=s.ground(g,d*(o.pose(g).w+1.863));u.beam(r.iron,Q(x,0,.007),Q(x,0,.704),.06,.043,7),u.beam(r.cream,Q(x,0,.61),Q(x,0,.656),.049,.049,7),ke(s,x,"bollard")}}u.build(t,"Paving")}let l=new ae;for(let c=0,u=o.z3-3;u<o.z4;u+=14.5,c++){let h=c%2?1:-1,d=s.ground(u,h*(o.pose(u).w+2.73));ke(s,d,"streetlight");let f=(g,x)=>Q(d,-h*g,x);l.beam(r.iron,f(0,-.13),f(0,5.64),.092,.048,9),l.beam(r.iron,f(0,-.16),f(0,.835),.166,.14,8),l.tube(r.iron,[f(0,4.77),f(.28,5.32),f(1.127,5.97),f(1.957,5.929),f(2.241,5.64)],.05,7,12),l.beam(r.iron,f(2.242,5.365),f(2.242,5.688),.416,.076,10),l.ball(r.glass,...f(2.24,5.351),.292,.151,.293,12),i.lamps.push({...d,x:f(2.24,5.291)[0],z:f(2.24,5.291)[2],y:d.y+5.291,type:"village"})}for(let c of[o.z3+79,o.z3+332,o.z3+505,n]){let u=c===n?25:3.88;for(let h of[-1,1]){if(c===n&&h===1)continue;let d=h>0?1:-1,f=c===n?13.24:29.37;l.patch(a,Math.ceil(u*2),Math.ceil(f),(g,x)=>{let m=c+(g-.5)*u*2,p=s.ground(m,d*(o.pose(m).w+3.73+f*x));return[p.x,p.y+.114,p.z,g*u*.779,x*f*.464]},h>0)}}for(let c of[n-19,n-12,n+12,n+19]){let u=s.ground(c,-12.271);e.plant("Olive",u,1.1),l.beam(r.stone,Q(u,0,-.57),Q(u,0,.448),1.15,1.065,12),l.beam(r.cap,Q(u,0,.443),Q(u,0,.572),1.191,1.176,12);let h=s.ground(c,-9.678);for(let d=0;d<3;d++)se(l,r.wood,h,-.21+d*.17,.611,0,.146,.059,1.98);for(let d of[-1,1])se(l,r.iron,h,-.09,.312,.817*d,.495,.592,.079);se(l,r.wood,h,-.254,.914,0,.048,.225,1.916),ke(s,h,"piazza bench")}l.build(t,"Square and lights")}function xd(i,t){let e=i.w,n=e.r,s=qt(i.scene,"Borgo"),r=Ae(44),o=w1(i);o.common=i.palette;let a=n.z3+216,l=[n.z3+79,n.z3+332,n.z3+505],c=md(e,e.ground(a,-24.91),-1,15.68,13.27,"Campanile",1,0);if(!c)throw Error("Landmark site blocked");let u=new ae,h=new gl;E1(h,u,o,c,i),u.build(s,"Campanile fittings"),h.finish(s,"San Mauro"),i.square=a;for(let f=0;f<3;f++)for(let g of[-1,1]){let x=n.z3+4.798+r()*3;for(;x<n.z4-3;){let m=7.86+r()*5.1,p=6.45+r()*3.39,y=dh[Math.floor(r()*dh.length)],M=n.pose(x).w+4.13+p/2+f*13.92+r()*(f?3.42:1.05);if(!(g<0&&Math.abs(x-a)<31&&f<2)&&!l.some(_=>Math.abs(x-_)<4.09+m*.5)){let _=e.ground(x,g*M);md(e,_,g,m,p,y,f,e.buildings.length)&&(x+=m*.53)}x+=m*.52+1.21+r()*1.75}}let d=new Map;for(let f of e.buildings){if(f===c)continue;let g="Ward "+Math.floor((f.s-n.z3)/65)+" / "+(f.tier?"hillside":"street");d.has(g)||d.set(g,{block:new gl,detail:new ae});let{block:x,detail:m}=d.get(g);f.height=e.ray,T1(x,m,o,f,r),delete f.height}for(let[f,{block:g,detail:x}]of d)g.finish(s,f),x.build(s,f+" fitting");C1(i,s,t,a);for(let f=n.z3+8;f<n.z4;f+=7.1)for(let g of[-1,1]){let x=e.ground(f,g*(10.264+r()*32));t.plant(r()<.37?"Olive":"Cypress",x,.724+.47*r())}s.userData={archetypes:[...new Set(e.buildings.map(f=>f.archetype))],count:e.buildings.length},i.windows=o.glass}function _d(i,t){let{w:e,palette:n}=i,s=e.r,r=Ae(89158),o=qt(i.scene,"Festa della costa"),a=n.paint("Fired clay",13785653,.85,.01),l=n.paint("Sea blue fabric",491156,.94,0),c=[n.orange,n.cream,l,n.cream,a],u=new ae;for(let h=0;h<9;h++){let d=s.z3+37+h*73.5,f=e.ground(d),g=x=>Q(f,(x-.5)*18.236,6.56-1.036*Math.sin(x*Math.PI),1.85*(x-.5));for(let x of[0,1]){let m=g(x),p=e.ray(m[0],m[2]);u.beam(n.iron,[m[0],p-.3,m[2]],m,.046),ke(e,{...f,x:m[0],y:p,z:m[2]},"festival post")}u.tube(n.iron,Array.from({length:16},(x,m)=>g(m/15)),.013,4,20);for(let x=1;x<=27;x++){let m=x/29,p=.34+.27*r(),y=.18*r();u.patch(c[(x+h)%5],2,2,(M,_)=>{let S=g(m+.0186*_*(M-.5));return[S[0],S[1]-p*(1-_),S[2]+y*(1-_)+.056*Math.sin(M*3.14)]}),u.ball(n.glass,...g(m-.011),.036,.061,.036,5)}}u.build(o,"Garlands");for(let h=s.z3;h<s.z4;h+=78){u=new ae;for(let d of[-1,1])for(let f=0;f<5;f++){let g=h+r()*78;if(g>s.z4-4)continue;let x=s.pose(g).w+2.933,m=e.ground(g,x*d);if(f===1)u.beam(n.iron,Q(m,0,.031),Q(m,0,.916),.242,.285),u.beam(n.rail,Q(m,0,.918),Q(m,0,.987),.308,.276),u.beam(n.rubber,Q(m,0,.985),Q(m,0,.99),.163),ke(e,m,"bin");else{let p=r()<.75?a:l;u.beam(p,Q(m,0,.061),Q(m,0,.58),.216,.359,12),u.beam(p,Q(m,0,.566),Q(m,0,.664),.393,.397,12);let y={...m,y:m.y+.494};for(let M=0;M<19;M++){let _=r()*6.28,S=Math.cos(_)*.234,v=Math.sin(_)*.234,w=.359+r()*.48;u.beam(n.iron,Q(y,S*.56,.01,v*.56),Q(y,S,w,v),.019,.009,4),u.ball(M%2?n.orange:n.cream,...Q(y,S,w,v),.073,.064,.079,6)}ke(e,m,"flower urn")}}u.build(o,"Street pots")}}var ET=Math.PI*2,R1=`
  varying vec2 v;
  void main(){
   v=uv*2.-1.;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
   p.xy+=position.xy;
   gl_Position=projectionMatrix*p;
  }`;function ph(i,t){return new ge({name:"Optical halo",vertexShader:R1,transparent:!0,blending:Ti,depthWrite:!1,fragmentShader:`uniform vec3 tint;varying vec2 v;void main(){
    float r=dot(v,v);float light=pow(clamp(1.-sqrt(r),0.,1.),3.15)*.59+.66*exp(-93.*r)+.097*exp(-318.*v.y*v.y-2.*v.x*v.x);
    gl_FragColor=vec4(tint*light,1.);
  }`,uniforms:{tint:{value:new Ft(i).multiplyScalar(t)}}})}function I1(){let i=new zn(.084,2.05,9.85,18,1,!0).rotateX(Math.PI/2).translate(0,-.24,-4.925),t=new ge({name:"Light shafts",transparent:!0,blending:Ti,depthWrite:!1,side:De,vertexShader:"varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"varying vec2 v;void main(){gl_FragColor=vec4(.59,.746,1.,.085*pow(v.y,3.));}"});return{g:i,mat:t}}function vd(i){let{scene:t,palette:e}=i,n=qt(t,"Night illumination"),s=[],r=[],o=[],a=[],l=I1(),c=ph(16749123,1.69),u=ph(15070719,1.37),h=ph(16717073,.982),d=new bn(3.59,3.59),f=new bn(1.37,1.37);for(let m=0;m<7;m++){let p=new Dr(15857151,0,87,m<2?.399:.437,.642,1.685);p.name="Projector "+m,n.add(p,p.target),s.push(p)}for(let m=0;m<6;m++){let p=new Ur(16751181,0,16,1.73);p.name="Lantern "+m,n.add(p),r.push(p)}for(let m of i.lamps){let p=ve(n,d,m.type==="grid"?u:c,"Street glow",m.x,m.y-.18,m.z);o.push({p:m,g:p})}for(let m=0;m<6;m++){let p=qt(n,"Car lamps"),y=[];for(let M of[-1,1])y.push({tail:ve(p,f,h,"Rear halo"),nose:ve(p,f,u,"Front halo"),beam:ve(p,l.g,l.mat,"Cone")});a.push({rig:p,list:y})}let g=Array.from({length:6},()=>new Kt(1e4,1e4,0,1)),x=new Float32Array(6);dn(i.roadMat,m=>{m.uniforms.back={value:g},m.uniforms.stopLux={value:x},m.fragmentShader=`uniform vec4 back[6];uniform float stopLux[6];
`+m.fragmentShader.replace("#include <opaque_fragment>",`
    for(int i=0;i<6;i++){
     vec2 d=vWorld.xz-back[i].xy,axis=back[i].zw;
     float z=dot(d,vec2(-axis.y,axis.x)),x=abs(dot(d,axis));
     float strip=exp(-2.71*abs(x-.64)-.843*abs(z));
     outgoingLight+=vec3(.91,.016,.003)*strip*stopLux[i]*(.47+4.31*asphalt.r);
    }
    #include <opaque_fragment>
   `)},"tail bounce"),i.nightRig={objects:n,spots:s,lamps:r,flares:o,perCar:a,update(m){let p=i.night,y=i.camera;n.visible=p,e.glass.color.set(16767896).multiplyScalar(p?6.81:1.18),e.bright.color.set(16774374).multiplyScalar(p?3.76:1.5),e.marker.color.set(16750350).multiplyScalar(p?2.61:1.13);let M=m[0]?.root.position??y.position,_=v=>Math.hypot(v.x-M.x,v.z-M.z),S=p?i.lamps.map(v=>({p:v,d:_(v)})).sort((v,w)=>v.d-w.d):[];for(let v=0;v<r.length;v++){let{p:w,d:A}=S[v]||{},b=r[v];if(!w||A>74){b.intensity=0;continue}b.position.set(w.x,w.y-.21,w.z),b.color.set(w.type==="grid"?16768941:16751953),b.intensity=(w.type==="tower"?353:w.type==="grid"?421:172)*(1-gt(30,66,A))}for(let{g:v,p:w}of o)v.visible=_(w)<450;for(let v of s)v.intensity=0;for(let v=0;v<6;v++){let w=m[v],{rig:A,list:b}=a[v];if(A.visible=!!w&&w.root.visible,x[v]=0,!A.visible)continue;let{root:T,k:C,m:I}=w,L=_(T.position),D=I.length/2,O=-T.rotation.y,N=Math.cos(O),G=Math.sin(O);if(g[v].set(T.position.x-G*(D+.386),T.position.z+N*(D+.386),N,G),x[v]=(p?.278:.011)*(C.stop.color.r>2?2.8:1),!p)continue;A.position.copy(T.position),A.quaternion.copy(T.quaternion);let V=(y.position.x-T.position.x)*G-(y.position.z-T.position.z)*N;for(let q=0;q<2;q++){let Z=q?1:-1,{nose:it,tail:xt,beam:Bt}=b[q],ee=w.type?.593:.514;if(it.position.set(.582*Z,ee,-D-.055),xt.position.set(.673*Z,w.type?.733:.686,D+.031),it.visible=V>1,xt.visible=V<-1,Bt.position.copy(it.position),v&&q===1)continue;let Zt=s[v===0?q:v+1],$=v===0?.592*Z:0;Zt.position.copy(T.localToWorld(ie($,ee,-D-.18))),Zt.target.position.copy(T.localToWorld(ie($*2.93,-.55,-28))),Zt.intensity=(v?1010:1546)*(1-gt(48,86,L))}}}}}async function yd(i,t){td(i),nd(i),await t(.62,"Shaping the waterfront"),od(i);let e=new dl(i);sd(e),rd(e),ld(e),ud(i,e),fd(i),await t(.69,"Tiling the roofs"),xd(i,e),_d(i,e),await t(.75,"Planting the woods"),cd(e),e.finish(),i.grove=e,vd(i),i.validation=Rf(i.w)}var to=[["idle",945],["sportIdle",1145],["low",1560],["cruise",2270],["mid",3370],["load",4750],["red",6830]],gh=[["idleOff",945],["rollOff",2270],["highOff",3770],["sportOff",6050]],bd=["surf","wind","rush","birds","insect","stone","gravel","dirt","slip","scrub","metal","hiss"],P1=["gull","induction","chime","impact","thump","clank","crackle"],mh=[...to,...gh].map(i=>i[0]).concat(bd,P1),Md=i=>Tt(i)**1.38;function L1(i,t,e){let n=t[e][1],s=t[e-1]?.[1],r=t[e+1]?.[1],o=i<n?s===void 0?1:(i-s)/(n-s):r===void 0?1:(r-i)/(r-n);return Math.sin(Tt(o)*Math.PI*.5)}var _l=class{constructor(){this.volumes={master:.86,sfx:.84,music:.54},this.values={},this.active=new Set,this.rack=[],this.last={},this.events=[],this.maximum=0,this.gather=!1,this.ready=!1}async preload(t){let e=0;await Promise.all(mh.map(async n=>{let s=await fetch("assets/audio/"+n+".wav");if(!s.ok)throw Error("missing sound "+n);this.values[n]=await s.arrayBuffer(),t(++e/mh.length,n)}))}unlock(){if(this.ctx)return this.ctx.state==="suspended"&&this.ctx.resume(),this.unlocking;let t=this.ctx=new AudioContext({latencyHint:"interactive",sampleRate:48e3});t.resume();let e=this.output=t.createGain(),n=t.createDynamicsCompressor();n.threshold.value=-8,n.knee.value=5,n.ratio.value=10,n.attack.value=.004,n.release.value=.147;let s=this.limiter=t.createWaveShaper();s.curve=Float32Array.from({length:8193},(r,o)=>.865*Math.tanh((o/4096-1)*1.27)),e.connect(n).connect(s).connect(t.destination),this.buses={};for(let r of["player","ai","sfx","ambience","ui","music"]){let o=this.buses[r]=t.createGain();if(r==="player"){let a=this.eq=t.createBiquadFilter();a.type="lowshelf",a.frequency.value=211,o.connect(a).connect(e)}else o.connect(e)}return this.adjust(),this.unlocking=Promise.all(mh.map(async r=>this.values[r]=await t.decodeAudioData(this.values[r]))).then(()=>{this.ready=!0;for(let r of["load","off"]){let o=r==="load"?to:gh;for(let[a]of o)this.rack.push({...this.play(a,"player",0,1,!0),band:r})}this.world=Object.fromEntries(bd.map(r=>[r,this.play(r,["surf","birds","insect","wind"].includes(r)?"ambience":"sfx",0,1,!0)])),this.traffic=Array.from({length:5},(r,o)=>this.play(o%2?"mid":"load","ai",0,1,!0,!0)),this.bedCount=this.active.size,this.signature()}),this.unlocking}adjust(t={}){if(Object.assign(this.volumes,t),!this.ctx)return;let e=this.ctx.currentTime;this.output.gain.setTargetAtTime(Md(this.volumes.master),e,.027);for(let[n,s]of Object.entries(this.buses)){let r=n==="music"?this.volumes.music:this.volumes.sfx,o={ui:.39,player:1,ai:.67,sfx:.81,ambience:.34,music:.45}[n];s.gain.setTargetAtTime(Md(r)*o*(this.paused&&!["ui","music"].includes(n)?.015:1),e,.039)}}play(t,e,n,s=1,r=!1,o=!1,a=0){let l=this.ctx,c=l.createBufferSource(),u=l.createGain(),h={key:t,source:c,volume:u,bus:e};if(c.buffer=this.values[t],c.loop=r,c.playbackRate.value=s,u.gain.value=n,c.connect(u),o){let d=h.pan=l.createPanner();d.panningModel="equalpower",d.distanceModel="inverse",d.refDistance=4.5,d.rolloffFactor=1.13,u.connect(d).connect(this.buses[e])}else u.connect(this.buses[e]);return this.active.add(h),this.maximum=Math.max(this.maximum,this.active.size),c.onended=()=>{this.active.delete(h),c.disconnect(),u.disconnect(),h.pan?.disconnect()},c.start(l.currentTime+a),h}blip(t=620,e=.08,n=.28,s=0){if(!this.ctx)return;let r=this.ctx,o=r.createOscillator(),a=r.createGain(),l=r.currentTime+s;o.type="sine",o.frequency.setValueAtTime(t,l),o.frequency.exponentialRampToValueAtTime(t*.974,l+e),a.gain.setValueAtTime(0,l),a.gain.linearRampToValueAtTime(n,l+.007),a.gain.exponentialRampToValueAtTime(1e-4,l+e),o.connect(a).connect(this.buses.ui);let c={source:o,volume:a,bus:"ui"};this.active.add(c),this.maximum=Math.max(this.maximum,this.active.size),o.onended=()=>{this.active.delete(c),o.disconnect(),a.disconnect()},o.start(l),o.stop(l+e)}signature(){this.ready&&[.665,.997,1.185,1.331].forEach((t,e)=>this.play("chime","music",.128,t,!1,!1,e*.16))}navigate(t=!1){this.blip(t?750:514,t?.145:.053,.146),t&&this.blip(1130,.12,.12,.047)}pausedMode(t){this.paused=t,this.adjust()}event(t,e={}){this.gather&&this.events.push({name:t,t:this.ctx.currentTime-this.origin,...e})}clear(){if(!this.ready)return;this.last={};let t=this.ctx.currentTime;for(let e of this.active)e.source.loop?e.volume.gain.setTargetAtTime(0,t,.042):e.bus!=="ui"&&(e.volume.gain.cancelScheduledValues(t),e.volume.gain.setTargetAtTime(0,t,.015),e.source.stop(t+.078));this.pausedMode(!1)}adjustVoice(t,e,n=1,s=.029){let r=this.ctx.currentTime;t.volume.gain.setTargetAtTime(Math.max(0,e),r,s),t.source.playbackRate.setTargetAtTime(Tt(n,.3,2.5),r,.026)}update(t,e,n){if(!this.ready||!t||this.paused)return;let{w:s,cars:r,me:o}=t,a=s.r,l=this.last,c=this.ctx.currentTime,u=Tt(Math.abs(o.v)/46),h=o.type===1,d=o.rpm,f=gt(0,.74,o.throttle),g=o.shift>.044?.56:1,x=e!=="race";l.type!==o.type&&(this.eq.gain.setTargetAtTime(h?-2.61:3.67,c,.07),l.type=o.type);for(let C=0;C<this.rack.length;C++){let I=C>=to.length,L=I?gh:to,D=I?C-to.length:C,[O,N]=L[D],G=this.rack[C],V=d*(h?1.116:.954),q=L1(V,L,D),Z=I?.16+.71*(1-f):.46+.54*f,it=q*Z*g*(x?.47:.862)*(h?.919:1);!I&&D===0&&h&&(it*=.51),O==="red"&&d>7980&&(it*=.72+.25*Math.sin(37*c)),this.adjustVoice(G,it,Tt(V/N,.61,1.651)*(h?1.17:.89))}l.gear!==void 0&&l.gear!==o.gear&&!x&&(this.event("shift",{gear:o.gear}),this.play("thump","sfx",.335,.98),f>.48&&this.play("crackle","sfx",.139,1.518)),!l.boost&&o.boost>.22&&!x&&(this.event("nitro"),this.play("induction","sfx",.6,1.61),this.play("crackle","sfx",.36,1.3)),o.hit>.13&&(!l.hit||l.hit<=0)&&(this.event("impact"),this.play("impact","sfx",.679+Math.min(.63,o.impact*.036),.73),this.play("clank","sfx",.41,.77)),o.slip>.24&&!l.slip&&u>.21&&this.event("slip",{slip:o.slip});let m=1-gt(a.span/2-4,a.span/2+5,Math.abs(o.s-a.bridge));m>.5&&!l.bridge&&this.event("bridge");let p=gt(a.z2-36,a.z2+36,o.s),y=gt(a.z3-32,a.z3+32,o.s),M=gt(a.z4-35,a.z4+35,o.s),_=gt(a.length-125,a.length-67,o.s),S=1-p+_,v=M-_,w=y-M,A=(C,I,L)=>this.adjustVoice(this.world[C],I,L,.052);A("surf",.486*S*(n?.54:1),.98),A("birds",v*(n?.042:.39),.96),A("insect",(.028+.46*v+.041*w)*(n?1:.28),1.04),A("wind",.128+.474*(p-y)+.316*u*u,.66+.32*u),A("rush",.046+.207*u*u,.53+.71*u),w>.72&&(!(l.bell>0)||c-l.bell>12)&&(this.play("chime","ambience",.289,.376),l.bell=c),S>.77&&(!(l.gull>0)||c-l.gull>14)&&(this.play("gull","ambience",n?.034:.184,.782),l.gull=c),A("stone",u*(o.ground==="curb"?.216:.053)+m*.181,.421+.604*u),A("dirt",(o.ground==="dirt"?.424:0)*u,.631+.613*u),A("gravel",(.029+(o.ground==="sand"?.672:0))*u,.491+.713*u),A("slip",.674*o.slip,.341+.144*u+.087*o.slip),A("scrub",.316*o.slip,.541+.138*o.slip),A("metal",.65*o.scrape+m*.077,.42+.312*u),A("hiss",.383*o.boost,.781+.918*o.boost+.251*u);let b=Math.cos(o.h),T=Math.sin(o.h);for(let C=0;C<5;C++){let I=this.traffic[C],L=r[C+1],D=L.x-o.x,O=L.z-o.z,N=Math.hypot(D,O),G=T*D-b*O,V=Math.sin(L.h)*L.v-T*o.v,q=-Math.cos(L.h)*L.v+b*o.v,Z=-(V*D+q*O)/Math.max(1,N);l["f"+C]*G<0&&N<12&&Math.abs(Z)>.16&&!x&&this.event("pass-by",{ai:L.id,distance:N}),l["f"+C]=G,I.pan.positionX.setTargetAtTime(D*b+O*T,c,.045),I.pan.positionY.setTargetAtTime(L.y-o.y,c,.045),I.pan.positionZ.setTargetAtTime(-G,c,.045),this.adjustVoice(I,(L.finished?0:.244)*(1-gt(46,79,N))*(x?.28:1),(.331+L.rpm/6660)*(1+Tt(Z/338,-.119,.119)),.044)}Object.assign(l,{gear:o.gear,boost:o.boost>.22,hit:o.hit,slip:o.slip>.24,bridge:m>.5})}stats(){return{rate:this.ctx?.sampleRate,active:this.active.size,peakVoices:this.maximum,buses:Object.keys(this.buses||{}),loops:[...this.active].filter(t=>t.source.loop).length,ai:this.traffic?.length||0,bands:this.rack.map(t=>({name:t.key,mode:t.band,length:t.source.buffer?.duration,loop:t.source.loop,buffer:t.source.buffer instanceof AudioBuffer})),events:this.events}}};var eo=i=>{if(!Number.isFinite(i))return"--:--.---";let t=Math.round(Math.max(0,i)*1e3);return Math.floor(t/6e4)+":"+String(Math.floor(t/1e3)%60).padStart(2,"0")+"."+String(t%1e3).padStart(3,"0")};function xh(i){let t=i.points,e=t.map(u=>u.x),n=t.map(u=>u.z),s=Math.min(...n),r=Math.min(...e),o=Math.min(236/(Math.max(...n)-s),163/(Math.max(...e)-r)),a=Math.max(...n),l=u=>[(a-u.z)*o+2,(u.x-r)*o+2];return{path:t.filter((u,h)=>h%6===0).map((u,h)=>(h?"L":"M")+l(u).map(d=>d.toFixed(2)).join(" ")).join("")+"Z",coord:l,origin:l(i.pose(i.cfg.finish))}}var D1=Math.PI*2,Ei="#ff6030",Ci="#70ffea",Yn="#fffaf5",vl=class{constructor(t,e){this.canvas=t,this.ctx=t.getContext("2d"),this.map=xh(e),this.trace=new Path2D(this.map.path),this.size()}size(){let t=Math.min(devicePixelRatio,2);this.canvas.width=Math.round(innerWidth*t),this.canvas.height=Math.round(innerHeight*t),this.scale=Math.min(this.canvas.width/1920,this.canvas.height/1080),this.w=this.canvas.width/this.scale,this.h=this.canvas.height/this.scale}label(t,e,n,s=20,r="left",o=Yn,a=!1){let l=this.ctx;l.font=(a?"italic 900 ":"750 ")+s+"px "+(a?'"Arial Black","Segoe UI",Arial':'"Segoe UI",Arial')+",sans-serif",l.fillStyle=o,l.textAlign=r,l.fillText(t,e,n)}line(t,e,n,s,r,o){let a=this.ctx;a.strokeStyle=r,a.lineWidth=o,a.beginPath(),a.moveTo(t,e),a.lineTo(n,s),a.stroke()}halo(t,e,n,s,r){let o=this.ctx;o.save(),o.translate(t,e),o.scale(n,s);let a=o.createRadialGradient(0,0,0,0,0,1);a.addColorStop(0,r),a.addColorStop(.63,"#0412204c"),a.addColorStop(1,"#07131e00"),o.fillStyle=a,o.fillRect(-1,-1,2,2),o.restore()}speed(t){let e=this.ctx;e.save(),e.translate(this.w-206,this.h-181),this.halo(18,23,243,213,"#031123b9");let n=2.586,s=6.689,r=(l,c,u,h,d)=>{e.strokeStyle=d,e.lineWidth=h,e.beginPath(),e.arc(0,0,u,l,c),e.stroke()};e.shadowColor="#030a16a5",e.shadowBlur=6,e.shadowOffsetY=3;let o=Tt(t.rpm/8150);r(n,s,132,11,"#071620be"),e.shadowBlur=e.shadowOffsetY=0;for(let l=0;l<48;l++){let c=n+(s-n)*l/48;if(r(c,c+(s-n)*.017,132,11,l/48<o?l>39?"#ff4931":Yn:l>39?"#ff59457c":"#d3dce658"),!(l%6)){let u=l/6;this.label(u,111*Math.cos(c),111*Math.sin(c)+6,16,"center",l>36?"#ff7856":"#e5ebf4",!0)}}r(n,n+(s-n)*o,145,3,t.boost>.19?Ci:Ei);let a=n+(s-n)*o;this.line(119*Math.cos(a),119*Math.sin(a),151*Math.cos(a),151*Math.sin(a),Ei,5),e.shadowColor="#03101dbc",e.shadowBlur=7,e.shadowOffsetY=3,this.label(Math.round(Math.abs(t.v)*3.6),-2,26,79,"center",Yn,!0),this.label("KM/H",-11,57,16,"center","#e4eaef"),e.fillStyle=Ei,e.beginPath(),e.roundRect(33,35,37,32,5),e.fill(),this.label(t.v<-.27?"R":t.gear,51,60,25,"center",Yn,!0),e.shadowBlur=e.shadowOffsetY=0,this.label("MINI-NITRO",-115,97,15,"left",Ci),this.label(Math.round(t.tank*100)+"%",116,97,16,"right",Yn,!0),e.transform(1,0,-.35,1,37,0);for(let l=0;l<22;l++){let c=Tt(t.tank*22-l);e.fillStyle="#132d39c1",e.fillRect(-115+l*10.55,107,8.9,11),e.fillStyle=t.boost>.25?"#fff":Ci,e.fillRect(-115+l*10.55,107,8.9*c,11)}e.restore()}mapDraw(t){let e=this.ctx;e.save(),e.translate(76,this.h-246),e.lineJoin="round",this.halo(99,89,213,176,"#051220c0"),e.shadowColor="#06111ecc",e.shadowBlur=7,e.shadowOffsetY=2,e.strokeStyle="#02111cbb",e.lineWidth=10,e.stroke(this.trace),e.strokeStyle="#fffcefce",e.lineWidth=5,e.stroke(this.trace),e.shadowBlur=e.shadowOffsetY=0;let[n,s]=this.map.origin;for(let r=0;r<3;r++)for(let o=0;o<4;o++)e.fillStyle=(r+o)%2?"#12202b":"white",e.fillRect(n-5+r*4,s-10+o*4,4,4);for(let r=t.length-1;r>=0;r--){let o=t[r],[a,l]=this.map.coord(o);e.save(),e.translate(a,l),e.beginPath(),r===0?(e.rotate(o.h),e.moveTo(16,0),e.lineTo(-11,-10),e.lineTo(-7,0),e.lineTo(-11,10),e.closePath(),e.strokeStyle="#071723",e.lineWidth=5,e.stroke(),e.fillStyle=Ci,e.fill()):(e.arc(0,0,6.5,0,D1),e.fillStyle="#ff592e",e.fill(),e.strokeStyle="#fff",e.lineWidth=1.5,e.stroke()),e.restore()}e.restore()}draw(t){let{race:e,phase:n}=t,s=this.ctx;if(s.setTransform(this.scale,0,0,this.scale,0,0),s.clearRect(0,0,this.w,this.h),!e)return;let{cars:r,me:o,cfg:a}=e,l=this.w,c=this.h;if(n==="intro"){this.halo(171,c-82,482,225,"#041523dd"),this.line(74,c-143,153,c-143,Ei,6),this.label("CALA D\u2019ORO",71,c-77,56,"left",Yn,!0),this.label(a.laps+" LAPS    /    "+(a.night?"NIGHT":"GOLDEN HOUR"),75,c-44,20);return}if(["countdown","race"].includes(n)&&(this.halo(40,20,463,214,"#0412209b"),this.halo(l-62,0,494,221,"#041220a5"),s.save(),s.shadowColor="#08121ed9",s.shadowBlur=6,s.shadowOffsetY=3,this.line(62,49,49,113,Ei,7),this.label("POSITION",78,56,17),this.label(e.position,74,118,66,"left",Yn,!0),this.label("/ 6",124,116,30,"left","#ffffffe0",!0),this.label("LAP",207,56,17),this.label(Math.min(a.laps,o.lapTimes.length+1),203,118,63,"left",Yn,!0),this.label("/ "+a.laps,254,116,30,"left","#ffffffe0",!0),this.label("LAP TIME",l-247,67,17,"right"),this.label(eo(e.time-o.lapStart),l-64,71,32,"right",Yn,!0),this.label("BEST",l-247,106,17,"right",Ci),this.label(eo(o.best),l-65,109,27,"right",Ci,!0),o.missed?this.label("RETURN TO CHECKPOINT",l*.5,114,28,"center",Ei,!0):Math.cos(Un(o.h-e.w.r.at(o.i).h))<-.4&&this.label("WRONG WAY",l*.5,114,28,"center",Ei,!0),s.restore(),this.speed(o),this.mapDraw(r),n==="countdown"||e.time<.673)){let u=n==="race"?0:Math.ceil(t.timer);this.halo(l/2,c*.346,232,221,"#08121e42"),s.save(),s.shadowColor="#09131db0",s.shadowBlur=17,s.shadowOffsetY=4,this.label(u||"GO",l/2,c*.413,172,"center",u?Yn:Ci,!0),this.line(l/2-89,c*.443,l/2+89,c*.443,u?Ei:Ci,7),s.restore()}}};var U1='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.7"><path d="M3 4l8 8-8 8M12 4l8 8-8 8"/></svg>',N1='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 6h5m5 0h10M2 12h11m5 0h4M2 18h4m5 0h11"/><circle cx="9.5" cy="6" r="2.4"/><circle cx="15.5" cy="12" r="2.4"/><circle cx="8.5" cy="18" r="2.4"/></svg>',Sd=i=>"#"+Xs[i][1].toString(16).padStart(6,"0"),Ys=(i,t)=>`<button class="primary" data-go="${i}">${t}${U1}</button>`,yl=(i,t)=>`<button class="secondary" data-go="${i}">${t}</button>`,_h=(i,t)=>`<button class="link" data-go="${i}">${t}</button>`,F1=[["Throttle","W / \u2191  \xB7  RT"],["Brake & reverse","S / \u2193  \xB7  LT"],["Steer","A D / \u2190 \u2192  \xB7  LS"],["Mini-nitro","Shift  \xB7  A / X / RB"],["Camera","C  \xB7  Y"],["Pause","Esc  \xB7  Start"]],no=(i,t,e,n)=>`<fieldset><legend>${t}</legend><div class="choice">${n.map(([s,r])=>`<button data-field="${e}" data-value="${s}" aria-pressed="${s===i[e]}">${r}</button>`).join("")}</div></fieldset>`,wd=i=>no(i,"Time of day","night",[[!1,"Golden hour"],[!0,"Night"]]),Td=i=>no(i,"Graphics","low",[[!1,"High"],[!0,"Low"]]),Ml=class{constructor(t){this.game=t,this.dom=document.querySelector("#front"),this.map=xh(t.w.r),this.dom.addEventListener("click",e=>{let n=e.target.closest("button");if(!n)return;let{go:s,field:r,value:o}=n.dataset;t.audio.navigate(!!s),s?t.command(s):r&&(t.config[r]=JSON.parse(o),t.change(r),this.show(t.phase),this.dom.querySelector('[data-field="'+r+'"][aria-pressed="true"]')?.focus({preventScroll:!0}))}),this.dom.addEventListener("input",e=>{if(e.target.tagName!=="INPUT")return;let n=e.target,s=n.dataset.mixer;n.parentElement.querySelector("output").textContent=n.value+"%",t.audio.adjust({[s]:Number(n.value)/100})})}show(t){let e=this.game,n=e.config,s=t,r=Gs[n.type],o=Xs[n.livery],a="",l="",c="",u="",h="";if(s==="main")a='<div class="eyebrow">Circuit racing</div><h1>Cala<br><span class="line2">d\u2019Oro</span></h1>',l=`<div class="track-facts"><span>${(e.w.r.length/1e3).toFixed(3)} km</span><span>6 drivers</span><span>4 sectors</span></div>`,h=Ys("garage","Start race")+_h("settings",N1+"Settings"),c=`<div class="mapcard"><svg viewBox="-3 -3 246 174"><path fill="none" stroke="#fff6" stroke-width="4" d="${this.map.path}"/><circle cx="${this.map.origin[0]}" cy="${this.map.origin[1]}" r="6" fill="#ff5d2c" stroke="white" stroke-width="2"/></svg><p class="micro">Cala d\u2019Oro &nbsp; / &nbsp; 01</p></div>`;else if(s==="garage")a=`<div class="eyebrow">01 &nbsp; / &nbsp; Garage</div><h2>${r.name} <i>${r.trim.split(" ")[0]}</i></h2><div class="car-description">${n.type?"Sport hatch":"Grand tourer"} &nbsp; \u2022 &nbsp; ${n.type?"2.8 L":"4.2 L"}</div>`,l=`<div class="selections">${no(n,"Car","type",[[0,"Veloce GT"],[1,"Rivale RS"]])}
     <div class="livery"><label class="row-label">Race colors</label><div class="colors">${Xs.map((f,g)=>`<button class="swatch" data-field="livery" data-value="${g}" style="--hue:${Sd(g)}" aria-label="${f[0]}" title="${f[0]}" aria-pressed="${g===n.livery}"></button>`).join("")}</div>
      <div class="micro"><b>${o[4]}</b> ${o[0]}</div></div>${wd(n)}</div>`,h=Ys("setup","Race setup")+_h("main","Back");else if(s==="setup")a='<div class="eyebrow">02 &nbsp; / &nbsp; Cala d\u2019Oro</div><h2>Race setup</h2>',l=`<div class="selections">${no(n,"Laps","laps",[[3,"3 laps"],[6,"6 laps"]])}${no(n,"Difficulty","difficulty",[[0,"Easy"],[1,"Normal"],[2,"Hard"]])}${wd(n)}${Td(n)}</div>`,h=Ys("start","To the grid")+_h("garage","Back");else if(s==="pause")a='<div class="eyebrow">Cala d\u2019Oro</div><h2>Paused</h2>',h=Ys("resume","Resume")+yl("restart","Restart")+yl("settings","Settings")+yl("main","Main menu");else if(s==="settings"){a='<div class="eyebrow">ALBA STRADA</div><h2>Settings</h2>';let f=(g,x)=>`<div class="slider"><label for="${g}">${x}<output>${Math.round(e.audio.volumes[g]*100)}%</output></label><input type="range" id="${g}" data-mixer="${g}" min="0" max="100" value="${Math.round(e.audio.volumes[g]*100)}"></div>`;l=`<div class="settings-grid"><div>${Td(n)}${f("master","Master")}${f("sfx","Sound effects")}${f("music","Music")}</div><div class="bindings"><span class="micro">Controls</span>${F1.map(([g,x])=>`<div>${g}<span>${x}</span></div>`).join("")}</div></div>`,h=Ys("back","Done")}else if(s==="results")a=`<div class="eyebrow">Cala d\u2019Oro &nbsp; / &nbsp; ${n.laps} laps</div><h2>Race results</h2>`,l=`<table><thead><tr><th>Pos</th><th>Driver</th><th>Car</th><th>Best lap</th><th>Race time</th></tr></thead><tbody>${e.race.results().map((f,g)=>`<tr class="${f.id?"":"player"}"><td>${String(g+1).padStart(2,"0")}</td><td>${f.name}</td><td><i class="trimmer" style="--hue:${Sd(f.livery)}"></i>${Gs[f.type].name}</td><td>${eo(f.best)}</td><td>${f.projected?"\u2248 ":""}${eo(f.time)}</td></tr>`).join("")}</tbody></table>`,h=Ys("restart","Race again")+yl("main","Main menu"),u="\u2248 &nbsp; Projected finish";else{this.dom.innerHTML="";return}let d=e.pad?["D-pad","A","B"]:["\u2191 \u2193","Enter","Esc"];this.dom.innerHTML=`<div class="shell ${s}">
      <header><div class="logo"><img src="icon.svg" alt="">ALBA<em>STRADA</em></div><div class="location"><i></i> Riviera &nbsp; / &nbsp; ${n.night?"Night":"Golden hour"}</div></header>
      <section class="main-content"><main>${a}${l}<div class="actions">${h}</div></main></section>${c}
      <footer><aside><span><kbd>${d[0]}</kbd> Navigate</span><span><kbd>${d[1]}</kbd> Select</span>${s!=="main"?"<span><kbd>"+d[2]+"</kbd> Back</span>":""}</aside><span>${u}</span></footer>
   </div>`}key(t){let e=Array.from(this.dom.querySelectorAll("button,input")),n=e.indexOf(document.activeElement);if(t==="Enter"||t==="Space"){let s=e[n];s?.tagName==="BUTTON"?s.click():this.dom.querySelector(".primary")?.click()}else if(["ArrowUp","ArrowDown","ArrowRight","ArrowLeft"].includes(t)){let s=t==="ArrowUp"||t==="ArrowLeft"?-1:1;if(n>=0&&e[n].tagName==="INPUT"&&(t==="ArrowLeft"||t==="ArrowRight")){let r=e[n];r.value=Number(r.value)+s*3,r.dispatchEvent(new Event("input",{bubbles:!0}));return}this.game.audio.navigate(),n<0&&(n=e.indexOf(this.dom.querySelector(".primary"))),e[Tn(n+s,e.length)]?.focus({preventScroll:!0})}else t==="Escape"&&this.game.command("back")}};var O1=["KeyW","KeyS","KeyA","KeyD","ShiftLeft","ShiftRight","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","KeyC","Enter","Space","Escape"],bl=class{constructor(t){this.game=t,this.keys=new Set,this.buttons=[],this.stick=0,this.padData={axis:0,throttle:0,brake:0,boost:!1},window.addEventListener("keydown",e=>{t.phase==="loading"||!O1.includes(e.code)||(e.preventDefault(),t.audio.unlock(),!e.repeat&&(this.keys.add(e.code),this.command(e.code)))}),window.addEventListener("keyup",e=>this.keys.delete(e.code)),window.addEventListener("pointerdown",()=>{t.phase!=="loading"&&t.audio.unlock()},{passive:!0}),window.addEventListener("blur",()=>this.keys.clear()),document.addEventListener("visibilitychange",()=>{document.hidden&&["intro","countdown","race"].includes(t.phase)&&t.command("pause")})}command(t){let e=this.game;["intro","countdown","race"].includes(e.phase)?(t==="KeyC"&&e.toggle(),t==="Escape"&&e.command("pause")):e.menu.key(t)}pad(t=Array.from(navigator.getGamepads?.()??[]).find(Boolean)){if(this.game.pad=!!t,!t){this.padData={axis:0,throttle:0,brake:0,boost:!1},this.buttons.length=0;return}let e=r=>t.buttons[r]?.pressed===!0,n=t.axes[0]||0,s=Math.sign(n)*Tt((Math.abs(n)-.117)/.883);this.padData={axis:s,throttle:t.buttons[7]?.value||0,brake:t.buttons[6]?.value||0,boost:e(0)||e(2)||e(5)};for(let[r,o]of[[9,"Escape"],[3,"KeyC"],[12,"ArrowUp"],[13,"ArrowDown"],[14,"ArrowLeft"],[15,"ArrowRight"],[0,"Enter"],[1,"Escape"]])e(r)&&!this.buttons[r]&&(![0,1].includes(r)||!["intro","countdown","race"].includes(this.game.phase))&&(this.game.audio.unlock(),this.command(o)),this.buttons[r]=e(r)}read(){let t=Df(this.keys),e=this.padData;return{throttle:Math.max(e.throttle,t.throttle),brake:Math.max(e.brake,t.brake),boost:e.boost||t.boost,axis:t.axis||e.axis}}};function B1(i){let t=new ge({name:"Exhaust flame",transparent:!0,depthWrite:!1,blending:Ti,side:ce,uniforms:{time:i.u.time},vertexShader:`varying vec2 coord;
   void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform float time;varying vec2 coord;
   void main(){
    float t=coord.y;
    float flicker=.792+.19*sin(17.*t-38.*time+4.*sin(coord.x*6.283+time*18.));
    vec3 fire=mix(vec3(.2,.77,3.2),vec3(1.58,.22,.028),smoothstep(.32,.91,t));
    gl_FragColor=vec4(fire,(1.-smoothstep(.014,1.,t))*flicker*.585);
   }`}),e=on(9,9,(n,s)=>{let r=n*6.2831853,o=.043*(1-s*s)*(.87+.28*Math.sin(s*5));return[o*Math.cos(r),o*Math.sin(r)+.024*s,.622*s]});return Array.from({length:6},()=>{let n=new In;n.visible=!1,n.name="Nitro jets";for(let s=0;s<4;s++)n.add(new Te(e,t));return i.scene.add(n),n})}var Sl=class{constructor(t){let n=new de,s=new Float32Array(3*510),r=new Float32Array(510*4),o=new Float32Array(510);n.setAttribute("position",new fe(s,3)),n.setAttribute("tint",new fe(r,4)),n.setAttribute("radius",new fe(o,1)),this.fire=B1(t),this.geom=n,this.items=[],this.rand=Ae(3106),this.count=510;let a=new ge({name:"Exhaust and tire mist",transparent:!0,depthWrite:!1,vertexShader:`attribute vec4 tint;attribute float radius;varying vec4 c;
      void main(){c=tint;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(radius/(-p.z),1.,226.);}`,fragmentShader:`varying vec4 c;
      void main(){vec2 p=2.*gl_PointCoord-1.;float a=1.-dot(p,p);
      if(a<=0.)discard;
      gl_FragColor=vec4(c.rgb,c.a*a*a);}`});this.points=new yr(n,a),this.points.name="Exhaust and contact",this.points.frustumCulled=!1,t.scene.add(this.points)}clear(){for(let t of this.fire)t.visible=!1;this.items.length=0,this.geom.setDrawRange(0,0)}update(t,e,n){let s=this.rand;for(let a of t){let l=a.boost>.15,c=a.slip>.346,u=["sand","dirt"].includes(a.ground),h=this.fire[a.id];if(h.visible=l,l){h.position.set(a.x,a.y,a.z),h.rotation.set(a.grade+a.pitch,-a.h,a.bank+a.roll,"YXZ");for(let g=0;g<4;g++){let x=h.children[g],m=g<2?-1:1;x.visible=!a.type||g%2===0,x.position.set(m*(a.type?.678:g%2?.724:.602),.263+g%2*.016,a.m.length/2-.013-g%2*.036),x.scale.set(.92,.92,a.boost*(.49+s()*.84))}}if(!l&&!c&&!u||Math.abs(a.v)<2)continue;let d=Math.cos(a.h),f=Math.sin(a.h);for(let g of[-1,1]){if(l)for(let x=0;x<3;x++){let m=g*(a.type?.68:.662)+(s()-.5)*.116,p=a.m.length/2+.156+s()*.352;this.items.push({x:a.x+d*m-f*p,y:a.y+.264-p*Math.sin(a.grade)+m*Math.sin(a.bank),z:a.z+f*m+d*p,vx:-f*6,vy:.4+s()*.65,vz:d*6,size:.021+s()*.026,life:.027,age:0,color:s()<.63?[.27,1.12,4.6]:[3.74,1.2,.12],alpha:.643})}if(u||c){let x=g*.81;this.items.push({x:a.x+d*x-f*a.m.rear,y:a.y+.17,z:a.z+f*x+d*a.m.rear,vx:s()*1.3-.7,vy:.6+s(),vz:s()*1.6-.8,size:.65+s()*.72,life:.83,age:0,color:u?[.677,.469,.26]:[.613,.638,.699],alpha:(u?.482:.263*a.slip)*(n.night?.216:1)})}}}let r=this.geom.attributes,o=0;this.items=this.items.filter(a=>{if(a.age>a.life)return!1;let l=a.age/a.life;return r.position.setXYZ(o,a.x,a.y,a.z),r.radius.setX(o,n.screen.beauty.height*a.size*(.62+l)),r.tint.setXYZW(o,...a.color,a.alpha*(1-l)**1.33),o++,a.x+=a.vx*e,a.y+=a.vy*e,a.z+=a.vz*e,a.age+=e,!0}),this.items.length>this.count&&this.items.splice(0,this.items.length-this.count);for(let a of Object.values(r))a.needsUpdate=!0;this.geom.setDrawRange(0,Math.min(o,this.count))}};var z1=["You","M. Vale","S. Ito","I. Serra","R. Costa","N. Park"],k1=[1,.951,.978,1.016,1.037,1.058];function V1(i){let{type:t,livery:e}=i;return Array.from({length:6},(n,s)=>({name:z1[s],type:(t+s)%2,livery:(e+s)%6,id:s}))}function H1(i){if(i.speeds)return;let t=i.r,e=t.points.length,n=new Float32Array(e);for(let s=0;s<e;s++){let r=Math.abs(t.at(s).k);n[s]=Math.min(43.861,Math.max(21.42,Math.sqrt(9.287/Math.max(1e-4,r))))}for(let s=2*e-1;s>=0;s--)n[s%e]=Math.min(n[s%e],Math.sqrt(2*7.22*t.ds+n[(s+1)%e]**2));i.speeds=n}function G1(i,t,e,n,s){let{r}=i,o=t.brain,a=Math.max(t.v,0),l=n*.5,c=t.odo-r.cfg.finish,u=1-gt(22,167,c),h=K(Tt(i.line[t.i].target*.44,-1.12,1.12),o.grid,u);o.until>s&&(h=o.pass);let d=1/0,f=null,g=1/0,x=1/0;for(let w of e){if(w===t||w.finished)continue;let A=r.delta(w.s,t.s),b=w.l-t.l;if(!(A<-12||A>46)&&(A>0&&Math.abs(b)<2.52&&A<d&&(d=A,f=w),w.l<.02?g=Math.min(g,Math.abs(A)):x=Math.min(x,Math.abs(A)),Math.abs(A)<9.81+Math.max(0,(a-w.v)*.344)&&Math.abs(b)<2.79)){let T=b>0?1:b<0?-1:w.id<t.id?1:-1,C=w.l-T*2.88;h=T>0?Math.min(h,C):Math.max(h,C)}}if(f&&d<24+l*7&&o.until<=s&&c>26){let w=f.l>0?-1:1;(w<0?g:x)>8.5&&t.v>f.v-2.74&&(o.pass=w*(2.31+.41*l),o.until=s+2.71,h=o.pass,o.attempts++)}o.lane+=Tt(Tt(h,-3.3,3.3)-o.lane,-.055,.055);let m=5.976+a*.37,p=r.pose(t.s+m,o.lane),y=Un(Math.atan2(p.x-t.x,t.z-p.z)-t.h),M=Math.atan(2*(t.m.front+t.m.rear)*Math.sin(y)/m)*(1.03+a*a*11e-5)+.046*y,_=i.speeds[Tn(t.i+Math.round(a*.31/r.ds),r.count)]*k1[t.id]*[.854,.968,1.018][n];if(f&&d<17){let w=6.69+(1-l)*1.362+Math.max(0,a-f.v)*.252;_=Math.min(_,Math.max(1.29,f.v+(d-w)*.963))}let S=_-a,v=Tt((s-.115*(6-t.id))/.34);return{axis:Lf(M,a),throttle:v*Tt(.537+.52*S),brake:Tt(-S*.48),boost:n===2&&_>44&&a>32&&S>2.8&&d>28&&t.tank>.33}}function W1(i,t,e){if(Math.abs(t.x-e.x)>5.1||Math.abs(t.z-e.z)>5.1)return;let n=Math.cos(t.h),s=Math.sin(t.h),r=Math.cos(e.h),o=Math.sin(e.h),a=0,l=0,c=0,u,h;for(let y of[-1,0,1])for(let M of[-1,0,1]){let _=y*(t.m.length*.5-.946),S=M*(e.m.length*.5-.946),v=t.x+_*s-e.x-S*o,w=t.z-_*n-e.z+S*r,A=Math.hypot(v,w);1.932-A>a&&(a=1.932-A,l=v/(A||1),c=w/(A||1),u=_,h=S)}if(!a)return;let d=l*s-c*n,f=l*n+c*s,g=l*o-c*r,x=l*r+c*o,m=t.v*d+(t.side+t.yaw*u)*f-(e.v*g+(e.side+e.yaw*h)*x),p=Math.min(.164,a*.503);if(t.x+=l*p,t.z+=c*p,e.x-=l*p,e.z-=c*p,m<0){let y=-m*1.257/(2+(.072*(f*u)**2+.072*(x*h)**2));if(t.v+=y*d,t.side+=y*f,e.v-=y*g,e.side-=y*x,t.yaw+=Tt(y*f*u*.072,-.376,.376),e.yaw-=Tt(y*x*h*.072,-.376,.376),y>.66)for(let M of[t,e])M.hit||(M.hit=.254,M.impact=y,M.contacts++)}ll(i,t),ll(i,e)}function X1(i,t,e,n,s){if(i.finished||i.odo<=t)return;let r=e.r,o=e.gates,a=r.length/o.length,l=r.cfg.finish+i.next*a;if(i.odo>=l&&t<l){let c=o[i.next%o.length],u=i.x-c.x,h=i.z-c.z;if(Math.abs(u*c.rx+h*c.rz)>c.w||Math.abs(u*c.rz-h*c.rx)>1.2||Math.cos(c.h-i.h)<.025){i.missed=!0;return}if(i.missed=!1,i.next++,i.next===1)return;if((i.next-1)%o.length===0){let d=n-i.lapStart;i.lapTimes.push(d),i.best=Math.min(i.best,d),i.lapStart=n,i.lapTimes.length>=s&&(i.finished=n)}}}function vh(i,t){return Math.min(i.odo,t.r.cfg.finish+i.next*t.r.length/t.gates.length)}var wl=class{constructor(t,e){this.cfg={...e},this.w=t,H1(t),this.time=0,this.turn=0,this.crosses=[],this.passes=[],this.order=[],this.cars=V1(e).map(({name:n,id:s,type:r,livery:o})=>{let[a,l]=t.r.cfg.grid[s===0?5:s-1],c=Ws(t,a,l,s,r);return Object.assign(c,{name:n,livery:o,next:0,lapStart:0,lapTimes:[],finished:0,best:1/0,missed:!1,maxOff:0,maxStuck:0}),c.brain={grid:l,lane:l,pass:l,attempts:0,until:0},c.previous=jc(c),c}),this.me=this.cars[0],this.updateOrder(),this.trail=new Map;for(let n of this.cars)for(let s of this.cars)n!==s&&n.odo+3<s.odo&&this.trail.set(n.id*10+s.id,!0)}updateOrder(){this.order=this.cars.slice().sort((t,e)=>t.finished||e.finished?(t.finished||1/0)-(e.finished||1/0):vh(e,this.w)-vh(t,this.w)),this.position=this.order.indexOf(this.me)+1}step(t){if(this.me.finished)return;let{w:e,cars:n}=this;this.turn++,this.time=this.turn*Xn;for(let s of n)s.previous=jc(s),s.before=s.odo,s.id&&(!s.control||this.turn%3===0)&&(s.control=G1(e,s,n,this.cfg.difficulty,this.time)),Nf(e,s,s.id?s.control:t);for(let s=0;s<n.length;s++)for(let r=s+1;r<n.length;r++){let o=n[s],a=n[r];if(!(o.finished||a.finished)&&(W1(e,o,a),this.turn%8===0&&this.time>1.01))for(let[l,c]of[[o,a],[a,o]]){let u=l.id*10+c.id;l.odo<c.odo-4.6&&this.trail.set(u,!0),l.odo>c.odo+4.6&&this.trail.get(u)&&(l.odo-c.odo<8&&Math.abs(l.l-c.l)>1.54&&l.v>c.v&&l.v>7&&this.passes.push({by:l.id,of:c.id,at:this.time,s:l.s,speed:l.v,otherSpeed:c.v,gap:Math.abs(l.l-c.l)}),this.trail.delete(u))}}for(let s of n)s.finished||(s.maxOff=Math.max(s.maxOff,s.off),s.maxStuck=Math.max(s.maxStuck,s.stuck),X1(s,s.before,e,this.time,this.cfg.laps));(this.turn%8===0||this.me.finished)&&this.updateOrder()}results(){return this.updateOrder(),this.order.map(t=>({id:t.id,name:t.name,type:t.type,livery:t.livery,best:t.best,projected:!t.finished,time:t.finished||Math.max(this.time+.001,this.time*(this.cfg.laps*this.w.r.length+this.w.r.cfg.finish)/Math.max(1,vh(t,this.w)))}))}audit(){return{time:this.time,passes:this.passes,results:this.results(),cars:this.cars.map(t=>({id:t.id,odo:t.odo,checkpoint:t.next,lapTimes:t.lapTimes,best:t.best,resets:t.events,maxOff:t.maxOff,maxStuck:t.maxStuck,maxWheelError:t.worst,minimumClearance:t.minClear,wheelChecks:t.checks,barriers:t.barriers,contacts:t.contacts,attempts:t.brain.attempts}))}}};var ts=i=>document.getElementById(i);function Ad(i,t){let e=Math.round(i*100);ts("percent").textContent=e+"%",ts("progress").style.width=e+"%",ts("phase").textContent=t}var q1=()=>new Promise(i=>requestAnimationFrame(()=>requestAnimationFrame(i))),yh=class{constructor(){this.config={type:0,livery:0,night:!1,low:!1,laps:3,difficulty:1},this.phase="loading",this.time=0,this.menuTime=0,this.bank=new Map,this.shown=[],this.audio=new _l,this.input=new bl(this),this.gpu=new nl({canvas:ts("game"),powerPreference:"high-performance",alpha:!1}),this.cameraStats={chase:0,cockpit:0,minGround:1/0,clips:0},this.history=[]}async init(){let t=async(a,l)=>{Ad(a,l),await q1()};await t(.027,"Surveying the coast"),this.w=Cf(await(await fetch("track.json")).json()),this.hud=new vl(ts("instruments"),this.w.r),this.menu=new Ml(this);let e=0,n=0,s=()=>Ad(.074+.346*e+.132*n,"Loading scenery and sound"),[r]=await Promise.all([Gf(this.gpu,a=>{e=a,s()}),this.audio.preload(a=>{n=a,s()})]);this.lib=r,await t(.56,"Lighting the coast");let o=this.pipe=new fl(this.gpu,r,this.w);this.cam=o.camera,await yd(o,t),zf(o),await t(.804,"Preparing the grid"),this.fx=new Sl(o);for(let a=0;a<6;a++)this.actor(a%2,a);o.install(),this.preview=Ws(this.w,73.5,0),this.preview.s=73.5,this.show([this.actor(0,0)]),await t(.861,"Warming up the renderer"),this.showcase("main"),await this.compile(t),await t(1,"Ready"),this.command("main"),window.addEventListener("resize",()=>{o.size(innerWidth,innerHeight),this.hud.size(),this.offset=!0,this.viewOffset(0)}),ts("loading").hidden=!0,this.last=performance.now(),window.__ALBA_TEST__?.(this),requestAnimationFrame(a=>this.frame(a))}async compile(t){let{pipe:e,gpu:n,cam:s,w:r}=this,o=Array.from(this.bank.values());this.viewOffset(0);for(let l of Object.values(this.lib.sets))for(let c of Object.values(l))n.initTexture(c);this.show(o);let a=0;for(let[l,c]of[[!0,!0],[!0,!1],[!1,!0],[!1,!1]]){e.quality(l),e.timeOfDay(c),e.nightRig.objects.visible=c,await n.compileAsync(e.scene,s);for(let u of[80,785,1746,2638]){let h;for(let[d,f]of o.entries()){let g=Ws(r,u+(d?d*6.2:0),d%2?2:-2,d,f.type);d||(h=g),f.sync(g,r,u===785&&!d,c),cl(f,d*6.2,l,u===785&&!d)}u===785?uh(s,o[0],h,0):Zr(s,Qc(r,h,{},0,!0)),e.nightRig.update(o),e.render(0,.56,u===785)}await t(.883+.032*a++,"Preparing "+(l?"low":"high")+(c?" \xB7 night":" \xB7 golden hour"))}this.show([o[0]]),this.showcase("main"),e.render(this.time)}mapCam(){return Of(this.w)}carStats(){return this.shown.map(Kf)}actor(t,e){let n=t*6+e;if(!this.bank.has(n)){let s=Jf(this.pipe.scene,this.lib,t,e,!0);Bf(s,!1),this.bank.set(n,s),s.root.visible=s.patch.visible=!1,this.pipe.install(s.root)}return this.bank.get(n)}show(t){for(let e of this.bank.values())e.root.visible=e.patch.visible=!1;for(let e of t)e.root.visible=e.patch.visible=!0,e.player=e===t[0],cl(e,0,this.pipe.low,!1);this.shown=t}change(t){t==="night"&&this.pipe.timeOfDay(this.config.night),t==="low"&&this.pipe.quality(this.config.low),(t==="type"||t==="livery")&&this.show([this.actor(this.config.type,this.config.livery)]),this.last=performance.now()}viewOffset(t){this.offset!==t&&(this.offset=t,t?this.cam.setViewOffset(innerWidth,innerHeight,Math.round(-innerWidth*t),0,innerWidth,innerHeight):this.cam.clearViewOffset(),this.pipe.fov=null)}state(t){this.phase=t,this.history.push(t),this.history.length>160&&this.history.shift(),this.menu.show(t),this.hud.draw(this),this.last=performance.now()}command(t){let e=this.config;if(t==="back"){let n={settings:this.beforeSettings,setup:"garage",garage:"main",pause:"resume",results:"main"}[this.phase];n&&this.command(n);return}t==="main"?(this.race=null,this.input.keys.clear(),this.audio.clear(),this.fx.clear(),this.cockpit=!1,this.timer=0,this.menuTime=0,this.acc=0,this.show([this.actor(e.type,e.livery)]),this.state("main")):t==="start"||t==="restart"?(this.audio.clear(),this.input.keys.clear(),this.fx.clear(),this.race=new wl(this.w,e),this.show(this.race.cars.map(n=>this.actor(n.type,n.livery))),this.camState={},this.cameraStats={chase:0,cockpit:0,minGround:1/0,clips:0},this.timer=4.92,this.acc=0,this.cockpit=!1,this.viewOffset(0),this.state("intro")):t==="pause"?(this.phase!=="settings"&&(this.frozen=this.phase),this.audio.pausedMode(!0),this.input.keys.clear(),this.state("pause")):t==="resume"?(this.audio.pausedMode(!1),this.state(this.frozen)):t==="settings"?(this.beforeSettings=this.phase,this.state("settings")):(t==="garage"||t==="setup")&&(this.menuTime=0,this.state(t))}toggle(){this.cockpit=!this.cockpit,this.camState={},this.audio.blip(369,.086,.147)}fixed(t){if(this.phase==="intro")this.timer-=Xn,this.timer<=0&&(this.timer=3,this.state("countdown"),this.audio.blip(438,.27,.534));else if(this.phase==="countdown"){let e=Math.ceil(this.timer);this.timer-=Xn,this.timer<1e-6?(this.timer=0,this.state("race"),this.audio.blip(925,.57,.59)):e!==Math.ceil(this.timer)&&this.audio.blip(438,.27,.534)}else this.phase==="race"&&(this.race.step(t),this.race.me.finished&&(this.cockpit=!1,this.camState={},this.audio.clear(),this.audio.blip(890,.31,.4),this.audio.signature(),this.state("results")))}advance(t,e){if(this.time+=t,!this.race){this.menuTime+=t;return}for(this.acc+=t;this.acc>=Xn;)this.fixed(typeof e=="function"?e(this):e),this.acc-=Xn}pose(t,e,n,s,r,o=.624,a=0){let l=t.root.localToWorld(ie(e,n,s)),c=t.root.localToWorld(ie(0,o,a));Zr(this.cam,{...l,fov:r,tx:c.x,ty:c.y,tz:c.z})}showcase(t){let e=this.shown[0];this.viewOffset(.171),e.type!==this.preview.type&&(this.preview=Ws(this.w,73.5,0,0,e.type)),e.sync(this.preview,this.w,!1,this.config.night);let n=this.menuTime;if(t==="garage"){let s=.836+n*.227;this.pose(e,5.93*Math.sin(s),1.326+.346*Math.sin(s*2),-5.93*Math.cos(s),42.1,.77)}else t==="setup"?this.pose(e,3.71+.46*Math.cos(.18*n),1.143,5.089,36.4,.73,.14):this.pose(e,3.72+.522*Math.sin(n*.131),1.127+.091*Math.sin(n*.247),5.183+.31*Math.cos(.19*n),38.7,.745,.071);this.pipe.nightRig.update(this.shown)}trackCamera(t,e,n=!1){this.viewOffset(0);let s=this.cam;if(this.cockpit){uh(s,this.shown[0],t,this.time),this.cameraStats.cockpit++;let r=this.shown[0].body.worldToLocal(s.position.clone());(Math.abs(r.x)>.61||r.y>=this.shown[0].design.roof-.06||r.y<.98||Math.abs(r.z)>.56)&&this.cameraStats.clips++}else{let r=Qc(this.w,t,this.camState,e,n);Zr(s,r);let o=this.w.r.near(r.x,r.z,t.s-r.boom);(r.clearance<.29||Math.abs(o.l)>this.w.limit(o.s,Math.sign(o.l))-.061)&&this.cameraStats.clips++,this.cameraStats.minGround=Math.min(this.cameraStats.minGround,r.clearance),this.cameraStats.chase++}}racePose(t){let{race:e,pipe:n}=this,s=e.cars.map(o=>Ff(o.previous,o,Tt(this.acc/Xn))),r=s[0];for(let o=0;o<6;o++){let a=this.shown[o],l=Math.hypot(r.x-s[o].x,r.z-s[o].z);a.root.visible=l<376,a.patch.visible=l<112,a.root.visible&&(a.sync(s[o],this.w,o===0&&this.cockpit,n.night),cl(a,l,n.low,o===0&&this.cockpit))}if(this.phase==="intro"){let o=gt(0,4.92,4.92-this.timer),a=this.w.ground(K(11,-30.59,o),K(-4.84,2.35,o)),l=this.w.ground(K(-3,-16,o),K(-1.31,2.35,o));Zr(this.cam,{...a,y:a.y+2.16+1.825*Math.sin(o*Math.PI),tx:l.x,ty:l.y+.79,tz:l.z,fov:57})}else this.trackCamera(r,t);return n.nightRig.update(this.shown),this.fx.update(s,t,n),this.audio.update(e,this.phase,n.night),r}render(t=0){if(this.phase==="pause"||this.phase==="settings"&&this.beforeSettings==="pause")return;let n;this.race?n=this.racePose(t):this.showcase(this.phase),this.pipe.render(this.time,n?Tt(Math.abs(n.v)/43):0,this.cockpit),this.hud.draw(this),this.afterFrame?.(this)}frame(t){let e=Math.min(.25,Math.max(0,(t-this.last)*.001));this.last=t,this.manual||(this.input.pad(),!["pause","settings","results"].includes(this.phase)&&this.advance(e,this.control||this.input.read()),this.render(e)),requestAnimationFrame(n=>this.frame(n))}},Y1=new yh;Y1.init().catch(i=>{throw ts("phase").textContent="Loading failed \xB7 "+i.message,console.error(i),i});export{yh as Game};
