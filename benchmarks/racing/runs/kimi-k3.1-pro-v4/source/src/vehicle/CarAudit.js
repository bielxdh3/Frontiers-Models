export function auditCar(car) {
  let triangles = 0;
  const materials = new Set();
  car.traverse(object => {
    if (!object.isMesh || !object.geometry) return;
    triangles += (object.geometry.index?.count ?? object.geometry.attributes.position.count) / 3;
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material);
  });
  const wheelHubs = car.children.filter(child => child.userData.isWheelHub);
  const cockpit = car.getObjectByName('Playable cockpit interior');
  const steeringWheel = car.getObjectByName('CockpitSteeringWheel');
  return {
    model: car.userData.modelName, lod0Triangles: Math.round(triangles), distinctMaterials: materials.size,
    chassisParentedWheelHubs: wheelHubs.length, cockpitInterior: !!cockpit,
    rotatingSteeringWheel: !!steeringWheel,
    pass: triangles >= 15000 && materials.size >= 6 && wheelHubs.length === 4 && !!cockpit && !!steeringWheel,
  };
}
