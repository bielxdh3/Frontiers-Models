// GLSL shared by all lit materials, injected by overriding a few three.js shader chunks once at start-up.
import * as THREE from 'three';
import { BEAM_GLSL } from './nightLights.ts';

export const SHARED_PARS = /* glsl */`
uniform float uTime; uniform vec3 uSunDir; uniform vec3 uSunColor; uniform float uNight;
uniform highp sampler2DShadow csmMap; uniform mat4 csmMat[4]; uniform vec4 csmRect[4]; uniform vec4 csmTexel; uniform float csmCount;
uniform sampler2D uSkyLut; uniform vec4 uFogP; uniform vec3 uFogTint;
uniform sampler2D uVis; uniform vec4 uVisRect; uniform vec3 uBounce; uniform float uAmbSat;
#ifdef USE_LAMPS
uniform highp sampler2D uLampData; uniform highp usampler2D uLampGrid; uniform vec4 uLampRect; uniform float uLampOn;
#endif
uniform vec4 uCarPos[ 6 ]; uniform vec4 uCarDim[ 6 ]; uniform float uCarN;
uniform vec4 uGlowPos[ 8 ]; uniform vec3 uGlowCol[ 8 ]; uniform float uGlowN; uniform vec4 uSpotOwn;
vec3 wposFromView( vec3 v ) { return ( vec4( v, 0.0 ) * viewMatrix ).xyz + cameraPosition; }
vec2 skyUv( vec3 d ) { return vec2( atan( d.z, d.x ) * 0.15915494 + 0.5, asin( clamp( d.y, -1.0, 1.0 ) ) * 0.31830989 + 0.5 ); }
float csmTap( vec3 c ) {
	const vec2 res = vec2( CSM_ATLAS );
#ifdef LOW_END
	vec2 k = 0.75 / res; return 0.25 * ( texture( csmMap, vec3( c.xy + vec2( - 0.45, - 1.0 ) * k, c.z ) ) + texture( csmMap, vec3( c.xy + vec2( 1.0, - 0.45 ) * k, c.z ) ) + texture( csmMap, vec3( c.xy + vec2( 0.45, 1.0 ) * k, c.z ) ) + texture( csmMap, vec3( c.xy + vec2( - 1.0, 0.45 ) * k, c.z ) ) );
#else
	vec2 uv = c.xy * res, base = floor( uv + 0.5 ); float s = uv.x + 0.5 - base.x, t = uv.y + 0.5 - base.y; base = ( base - 0.5 ) / res;
	float uw0 = 4.0 - 3.0 * s, uw1 = 7.0, uw2 = 1.0 + 3.0 * s, u0 = ( ( 3.0 - 2.0 * s ) / uw0 - 2.0 ) / res.x, u1 = ( ( 3.0 + s ) / uw1 ) / res.x, u2 = ( s / uw2 + 2.0 ) / res.x;
	float vw0 = 4.0 - 3.0 * t, vw1 = 7.0, vw2 = 1.0 + 3.0 * t, v0 = ( ( 3.0 - 2.0 * t ) / vw0 - 2.0 ) / res.y, v1 = ( ( 3.0 + t ) / vw1 ) / res.y, v2 = ( t / vw2 + 2.0 ) / res.y;
	float r = uw0 * vw0 * texture( csmMap, vec3( base + vec2( u0, v0 ), c.z ) ) + uw1 * vw0 * texture( csmMap, vec3( base + vec2( u1, v0 ), c.z ) ) + uw2 * vw0 * texture( csmMap, vec3( base + vec2( u2, v0 ), c.z ) );
	r += uw0 * vw1 * texture( csmMap, vec3( base + vec2( u0, v1 ), c.z ) ) + uw1 * vw1 * texture( csmMap, vec3( base + vec2( u1, v1 ), c.z ) ) + uw2 * vw1 * texture( csmMap, vec3( base + vec2( u2, v1 ), c.z ) );
	r += uw0 * vw2 * texture( csmMap, vec3( base + vec2( u0, v2 ), c.z ) ) + uw1 * vw2 * texture( csmMap, vec3( base + vec2( u1, v2 ), c.z ) ) + uw2 * vw2 * texture( csmMap, vec3( base + vec2( u2, v2 ), c.z ) );
	return r / 144.0;
#endif
}
vec3 csmCoord( int i, vec3 p, vec3 n, float soft ) {
	float tx = csmTexel[ i ] * ( i == 3 ? 2.2 : 1.0 ), nl = clamp( dot( n, uSunDir ), 0.0, 1.0 );
	vec3 q = p + n * tx * ( 0.6 + 1.9 * sqrt( 1.0 - nl * nl ) ) * soft + uSunDir * tx * 0.8;
	return ( csmMat[ i ] * vec4( q, 1.0 ) ).xyz;
}
/** Sun visibility from the tightest cascade containing the point, cross-faded at its border. */
float sunShadow( vec3 p, vec3 n, float soft ) {
	for ( int i = 0; i < 4; i ++ ) {
		if ( float( i ) >= csmCount && i < 3 ) continue;
		vec3 c = csmCoord( i, p, n, soft ); vec4 r = csmRect[ i ]; vec2 e = min( c.xy - r.xy, r.zw - c.xy ) / ( r.zw - r.xy ); float m = min( e.x, e.y );
		if ( m <= 0.004 || c.z <= 0.0 || c.z >= 1.0 ) continue;
		float v = csmTap( c ); if ( i == 3 ) return mix( 1.0, v, smoothstep( 0.0, 0.03, m ) );
		float k = smoothstep( 0.004, 0.07, m ); if ( k < 1.0 ) { int j = i + 1; if ( float( j ) >= csmCount ) j = 3; vec3 d = csmCoord( j, p, n, soft ); vec4 q = csmRect[ j ]; if ( all( greaterThan( d.xy, q.xy ) ) && all( lessThan( d.xy, q.zw ) ) ) v = mix( csmTap( d ), v, k ); }
		return v;
	}
	return 1.0;
}
/** Large-scale sky visibility (streets, tree cover), stored per ground cell: r = open sky at ground level, g = ground height, b = height of the surrounding occluders. */
float skyVis( vec3 p, vec3 n ) {
	vec2 uv = ( p.xz - uVisRect.xy ) * uVisRect.zw; if ( any( lessThan( uv, vec2( 0.0 ) ) ) || any( greaterThan( uv, vec2( 1.0 ) ) ) ) return 1.0;
	vec4 v = texture2D( uVis, uv ); float h = clamp( ( p.y - v.g ) / max( v.b, 0.5 ), 0.0, 1.0 ); return mix( v.r, 1.0, h * h * ( 3.0 - 2.0 * h ) );
}
/** Ambient light blocked by the cars standing on a surface: box-shaped, soft, darkest under the floor pan. */
float carAO( vec3 p ) { float o = 1.0; for ( int i = 0; i < 6; i ++ ) { if ( float( i ) >= uCarN ) break; vec3 d = p - uCarPos[ i ].xyz; if ( dot( d, d ) > 16.0 ) continue; float a = uCarPos[ i ].w, c = cos( a ), s = sin( a ); vec2 l = vec2( d.x * c + d.z * s, - d.x * s + d.z * c ); vec2 q = abs( l ) - uCarDim[ i ].xy; float e = length( max( q, 0.0 ) ) + min( max( q.x, q.y ), 0.0 ); float h = exp( - max( 0.0, abs( d.y ) - 0.1 ) * 2.5 ); o *= 1.0 - 0.90 * smoothstep( 0.50, - 0.42, e ) * h; } return o; }
/** Aerial perspective: distance and height dependent haze that converges to the sky colour in the viewing direction. */
vec4 aerial( vec3 p ) {
	vec3 d = p - cameraPosition; float L = length( d ); d /= L; float k = uFogP.y, dy = d.y * k * L, f = abs( dy ) > 1e-3 ? ( 1.0 - exp( - dy ) ) / dy : 1.0;
	float od = uFogP.x * max( 0.0, L - uFogP.z ) * exp( - k * max( cameraPosition.y, 0.0 ) ) * f; float a = 1.0 - exp( - od ); vec3 s = texture2D( uSkyLut, skyUv( normalize( vec3( d.x, max( d.y, 0.0 ) + 0.035, d.z ) ) ) ).rgb;
	return vec4( s * uFogTint, a * uFogP.w );
}
`;

/** Lamp grid (static street lights) and small moving glows (tail lights, nitro), evaluated with the material's own BRDF. */
const LOCAL_LIGHTS = /* glsl */`
#if defined( RE_Direct ) && defined( STANDARD )
{
	vec3 wP = wposFromView( - vViewPosition );
	#ifdef USE_LAMPS
	if ( uLampOn > 0.0 ) {
		vec2 g = ( wP.xz - uLampRect.xy ) * uLampRect.zw; ivec2 sz = textureSize( uLampGrid, 0 ); ivec2 c = ivec2( floor( g ) );
		if ( c.x >= 0 && c.y >= 0 && c.x < sz.x && c.y < sz.y ) {
			uvec4 ids = texelFetch( uLampGrid, c, 0 );
			for ( int k = 0; k < 4; k ++ ) {
				uint id = ids[ k ]; if ( id == 0u ) break; int q = int( id - 1u );
				vec4 A = texelFetch( uLampData, ivec2( q, 0 ), 0 ), B = texelFetch( uLampData, ivec2( q, 1 ), 0 ), C = texelFetch( uLampData, ivec2( q, 2 ), 0 );
				vec3 l = A.xyz - wP; float d2 = dot( l, l ), r = A.w; if ( d2 > r * r ) continue; float d = sqrt( d2 ); l /= d;
				float win = 1.0 - d2 * d2 / ( r * r * r * r ); float cone = smoothstep( C.w, C.w + 0.22, dot( - l, C.xyz ) );
				directLight.color = B.rgb * ( win * win * cone / ( d2 + 0.6 ) ) * uLampOn; directLight.direction = normalize( ( viewMatrix * vec4( l, 0.0 ) ).xyz ); directLight.visible = true;
				#ifdef LOW_END
				reflectedLight.directDiffuse += directLight.color * max( dot( geometryNormal, directLight.direction ), 0.0 ) * BRDF_Lambert( material.diffuseColor );
				#else
				RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
				#endif
			}
		}
	}
	#endif
	for ( int k = 0; k < 8; k ++ ) {
		if ( float( k ) >= uGlowN ) break; vec3 l = uGlowPos[ k ].xyz - wP; float r = uGlowPos[ k ].w, d2 = dot( l, l ); if ( d2 > r * r ) continue; float w = 1.0 - d2 / ( r * r ); l *= inversesqrt( d2 );
		directLight.color = uGlowCol[ k ] * ( w * w / ( d2 + 0.35 ) ); directLight.direction = normalize( ( viewMatrix * vec4( l, 0.0 ) ).xyz ); directLight.visible = true;
		#ifdef LOW_END
		reflectedLight.directDiffuse += directLight.color * ( 0.3 + 0.7 * max( dot( geometryNormal, directLight.direction ), 0.0 ) ) * BRDF_Lambert( material.diffuseColor );
		#else
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
		#endif
	}
}
#endif
`;

let done = false;
export function installChunks(atlas: number) {
  if (done) return; done = true; const C = THREE.ShaderChunk as any;
  C.fog_pars_fragment = SHARED_PARS.replace('CSM_ATLAS', atlas.toFixed(1)) + BEAM_GLSL; C.fog_pars_vertex = ''; C.fog_vertex = '';
  // sun shadow + optional translucency on the directional light
  let L: string = C.lights_fragment_begin; const mark = 'getDirectionalLightInfo( directionalLight, directLight );'; if (!L.includes(mark)) throw new Error('three.js light chunk changed');
  L = L.replace(mark, `${mark}
		vec3 sunWP = wposFromView( - vViewPosition ); vec3 sunGN = normalize( ( vec4( SHADOW_NORMAL, 0.0 ) * viewMatrix ).xyz );
		float sunV = sunShadow( sunWP, sunGN, SHADOW_SOFT ); vec3 sunRaw = directLight.color; directLight.color *= sunV;
		#ifdef USE_TRANSLUCENCY
		{ float tl = pow( clamp( dot( - geometryViewDir, normalize( directLight.direction + geometryNormal * 0.35 ) ), 0.0, 1.0 ), 3.0 ) * 0.85 + 0.30 * clamp( - dot( geometryNormal, directLight.direction ) * 0.6 + 0.4, 0.0, 1.0 ); reflectedLight.directDiffuse += sunRaw * mix( sunV, 1.0, 0.06 ) * tl * uTransl * translCol; directLight.color *= mix( 0.22, 1.0, LEAF_FACE ); }
		#endif`);
  const spot = 'getSpotLightInfo( spotLight, geometryPosition, directLight );'; if (!L.includes(spot)) throw new Error('three.js spot light chunk changed');
  L = L.replace(spot, `${spot}\n\t\t{ float hD = length( spotLight.position + vViewPosition ); directLight.color *= headBeam( - directLight.direction, - spotLight.direction ) * clamp( hD / 10.0, 0.10, 1.0 ); }\n#ifdef HEAD_GAIN\n\t\tdirectLight.color *= HEAD_GAIN;\n#endif\n#ifndef LOW_END\n\t\tif ( directLight.visible && directLight.color.r > 1e-5 ) directLight.color *= carShade( uSpotOwn[ UNROLLED_LOOP_INDEX ], wposFromView( - vViewPosition ), wposFromView( spotLight.position ) );\n#endif`);
  // split the image based light: large-scale sky visibility multiplies it, AO later removes the rest in screen space
  L += LOCAL_LIGHTS; C.lights_fragment_begin = '#ifndef SHADOW_NORMAL\n#define SHADOW_NORMAL geoN\n#endif\n#ifndef SHADOW_SOFT\n#define SHADOW_SOFT 1.0\n#endif\n#ifndef LEAF_FACE\n#define LEAF_FACE 1.0\n#endif\nvec3 geoN = nonPerturbedNormal;\n' + L;
  C.lights_fragment_maps += /* glsl */`
#if defined( STANDARD ) && defined( RE_IndirectDiffuse )
	{ vec3 wN = ( vec4( geometryNormal, 0.0 ) * viewMatrix ).xyz; vec3 wP2 = wposFromView( - vViewPosition ); float sv = skyVis( wP2, wN );
	#ifdef CAR_AO
	sv *= carAO( wP2 );
	#endif
	 iblIrradiance *= 1.0; float irL = dot( irradiance, vec3( 0.2126, 0.7152, 0.0722 ) ); irradiance = mix( vec3( irL ), irradiance, uAmbSat ) * sv + irL * ( 1.0 - sv ) * uBounce;
	#if defined( RE_IndirectSpecular )
	radiance *= mix( sv, 1.0, 0.15 ); 
	#ifdef USE_CLEARCOAT
	clearcoatRadiance *= mix( sv, 1.0, 0.35 );
	#endif
	#endif
	}
#endif
`;
  C.lights_fragment_maps = C.lights_fragment_maps.replace('iblIrradiance *= 1.0; ', '');
  // haze plus the data channel: a = share of indirect light (0..1), +2 for cars
  C.fog_fragment = /* glsl */`
{
	#ifndef NO_AERIAL
	vec4 haze = aerial( wposFromView( - vViewPosition ) );
	#ifdef ADDITIVE_HAZE
	gl_FragColor.rgb *= 1.0 - haze.a;
	#else
	gl_FragColor.rgb = mix( gl_FragColor.rgb, haze.rgb, haze.a );
	#endif
	#else
	vec4 haze = vec4( 0.0 );
	#endif
	#ifdef DATA_ALPHA
		float ind = 0.5;
		#ifdef STANDARD
		vec3 iL = reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular; ind = clamp( dot( iL, vec3( 0.3333 ) ) / max( dot( outgoingLight, vec3( 0.3333 ) ), 1e-5 ), 0.0, 1.0 );
		#endif
		gl_FragColor.a = ind * ( 1.0 - haze.a ) + DATA_ALPHA;
	#endif
}
`;
}
