export type Direction = 'up' | 'down' | 'left' | 'right';
export type RegionId = 'alba' | 'mercado' | 'bosque' | 'puerto' | 'valle' | 'sierra' | 'mascaras' | 'castillo';
export type Position = { map: string; x: number; y: number; facing: Direction };
export type TargetKind = 'mentor' | 'resident' | 'observe' | 'social' | 'master' | 'rival' | 'shop' | 'inn' | 'puzzle' | 'secret' | 'sign' | 'gate';
export type WorldState = { finalBossVisible?: boolean };
export type WorldGuest = { name: string; x: number; y: number; facing: Direction; speakingTo: string };
export type WorldTarget = {
  id: string; kind: TargetKind; name: string; x: number; y: number; region: RegionId;
  to?: Position; requires?: RegionId; auto?: boolean; facing?: Direction; speakingTo?: string; finalOnly?: boolean;
};
export type Palette = {
  grass: string; grassShade: string; darkGrass: string; sprout: string;
  road: string; roadShade: string; roadLight: string; flower: string;
  water: string; waterShade: string; waterLight: string;
  canopy: [string, string, string, string]; wall: [string, string, string]; roof: [string, string, string];
};
export type Region = { id: RegionId; name: string; subtitle: string; number: number; palette: Palette; arrival: Position };
export type Tile = 'grass' | 'detail' | 'road' | 'cobble' | 'water' | 'bridge' | 'wall' | 'floor' | 'rug' | 'sand';
export type Decoration = { type: 'tree' | 'pine' | 'palm' | 'bush' | 'flower' | 'rock' | 'fountain' | 'fence' | 'post' | 'planter' | 'crate' | 'table' | 'shelf' | 'bed' | 'counter' | 'lantern' | 'bunting' | 'market' | 'boat' | 'banner' | 'pedestal' | 'crop' | 'cliff' | 'arch'; x: number; y: number; shade?: number };
export type Building = { x: number; y: number; w: number; h: number; type: 'house' | 'inn' | 'shop' | 'tower' | 'manor'; shade?: number; door: number };
export type WorldMap = { id: string; name: string; region: RegionId; width: number; height: number; tiles: Tile[][]; targets: WorldTarget[]; decor: Decoration[]; buildings: Building[]; interior: boolean; hidden?: boolean; guests?: WorldGuest[] };

const palette = (v: Omit<Palette, 'water' | 'waterLight' | 'waterShade'>, water: [string, string, string] = ['#498baf', '#3c739b', '#77b8c4']): Palette => ({ ...v, water: water[0], waterShade: water[1], waterLight: water[2] });
const region = (id: RegionId, name: string, subtitle: string, number: number, p: Palette): Region => ({ id, name, subtitle, number, palette: p, arrival: { map: id, x: 17, y: 15, facing: 'up' } });

export const REGIONS: readonly Region[] = [
  region('alba', 'Pueblo del Alba', 'Donde comienza el camino', 1, palette({ grass: '#83a65c', grassShade: '#779e59', darkGrass: '#63894c', sprout: '#a1b773', road: '#d0b17c', roadShade: '#b89765', roadLight: '#dec28e', flower: '#efc66b', canopy: ['#304f37', '#426d42', '#5f8b4a', '#86a957'], wall: ['#ead7a3', '#c3a06e', '#f7e3b5'], roof: ['#a3533d', '#843f36', '#c87451'] })),
  region('mercado', 'Mercado Dorado', 'El precio de las palabras', 2, palette({ grass: '#b1aa6b', grassShade: '#a69c5d', darkGrass: '#807b4c', sprout: '#c3b77a', road: '#dbb480', roadShade: '#c09a6a', roadLight: '#ead09b', flower: '#d96948', canopy: ['#54583b', '#6c7547', '#889052', '#a6a963'], wall: ['#e7ca96', '#ba875a', '#f2dcad'], roof: ['#bc654a', '#914339', '#d68256'] })),
  region('bosque', 'Bosque de los Sabios', 'Escucha entre los árboles', 3, palette({ grass: '#658d69', grassShade: '#5a805e', darkGrass: '#416c59', sprout: '#84a680', road: '#b2a880', roadShade: '#988e6d', roadLight: '#c8bd95', flower: '#e3c9e0', canopy: ['#284740', '#365c4b', '#47775a', '#67976c'], wall: ['#c1bd94', '#918364', '#dbd4aa'], roof: ['#657c70', '#3f5858', '#899981'] }, ['#4e8f8a', '#3d766e', '#79afa3'])),
  region('puerto', 'Puerto Esperanza', 'Más allá de la marea', 4, palette({ grass: '#a2aa72', grassShade: '#929d65', darkGrass: '#788850', sprout: '#bac08b', road: '#d4bb90', roadShade: '#b39a74', roadLight: '#e9d1a3', flower: '#fff1bb', canopy: ['#385b49', '#4b7755', '#678f59', '#95ad72'], wall: ['#ead9af', '#b9a57b', '#f5e5bf'], roof: ['#527f94', '#3f566e', '#73a4ab'] }, ['#508eab', '#37779a', '#81c4c8'])),
  region('valle', 'Valle de la Amistad', 'Un lugar en la mesa', 5, palette({ grass: '#9ead6a', grassShade: '#8d9c5d', darkGrass: '#747f4f', sprout: '#b4bc79', road: '#d4b48d', roadShade: '#bc9778', roadLight: '#e7c8a0', flower: '#e6a0b1', canopy: ['#465a3c', '#687847', '#88964e', '#adac65'], wall: ['#eed1af', '#bc9586', '#f7e4c3'], roof: ['#a86476', '#7d495b', '#cd8590'] })),
  region('sierra', 'Sierra del Destino', 'La senda que queda', 6, palette({ grass: '#839176', grassShade: '#77836b', darkGrass: '#646f61', sprout: '#a4a98d', road: '#c6aa92', roadShade: '#ab8d7a', roadLight: '#dec5a6', flower: '#efe6bc', canopy: ['#464d50', '#58635d', '#6c7d65', '#8e9a75'], wall: ['#ddcbb3', '#aa9280', '#efe0cc'], roof: ['#777d85', '#575966', '#9c9ea0'] }, ['#719aa4', '#56818e', '#a1c2bd'])),
  region('mascaras', 'Ciudad de las Máscaras', 'El teatro de las apariencias', 7, palette({ grass: '#91947d', grassShade: '#808673', darkGrass: '#656d64', sprout: '#a3a28c', road: '#c4a594', roadShade: '#aa8980', roadLight: '#dabbac', flower: '#f1cb88', canopy: ['#42465c', '#57576b', '#70697a', '#92858b'], wall: ['#ded0b7', '#b1978c', '#efdec3'], roof: ['#796482', '#564b68', '#a0839d'] }, ['#6e8599', '#536b86', '#a1aabd'])),
  region('castillo', 'Castillo del Refranero', 'La memoria de todos', 8, palette({ grass: '#879584', grassShade: '#77877d', darkGrass: '#5e746f', sprout: '#a4ab94', road: '#c4b9a0', roadShade: '#aaa092', roadLight: '#ded3b8', flower: '#f2d0a0', canopy: ['#344a50', '#4c6364', '#697f73', '#8a9b87'], wall: ['#d1c7b9', '#989096', '#e8decb'], roof: ['#67677c', '#484c68', '#8d899b'] }, ['#617e99', '#4b6884', '#8ca8b3'])),
];
export const START_POSITION: Position = REGIONS[0].arrival;
export const REGION_BY_ID = Object.fromEntries(REGIONS.map((r) => [r.id, r])) as Record<RegionId, Region>;
export const DIRECTIONS: Record<Direction, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

const CAST: Record<RegionId, { resident: string; observe: string; social: string; shop: string; inn: string; puzzle: string; secret: string; shopTitle: string; innTitle: string; secretTitle: string }> = {
  alba: { resident: 'Nico', observe: 'Candelaria', social: 'Clara', shop: 'Nicolás', inn: 'Teresa', puzzle: 'Fuente de las Voces', secret: 'Cofre de la acequia', shopTitle: 'Tienda del Olivo', innTitle: 'Posada de la Campana', secretTitle: 'Huerto de las Luciérnagas' },
  mercado: { resident: 'Tomás', observe: 'Irene', social: 'Amalia', shop: 'Marisol', inn: 'Elvira', puzzle: 'La balanza antigua', secret: 'Caja del cambista', shopTitle: 'Almacén de Marisol', innTitle: 'Posada de los Toldos', secretTitle: 'Patio de las Monedas' },
  bosque: { resident: 'Jacinta', observe: 'Omar', social: 'Elías', shop: 'Lina', inn: 'Pascual', puzzle: 'El tronco que recuerda', secret: 'Urna de bellotas', shopTitle: 'La Herbolaria', innTitle: 'Refugio del Caminante', secretTitle: 'Claro de las Bellotas' },
  puerto: { resident: 'Marisol', observe: 'Aitana', social: 'Bruno', shop: 'Yago', inn: 'Rosa', puzzle: 'Bitácora del faro', secret: 'Cofre de la marea baja', shopTitle: 'La Cordelería', innTitle: 'Posada de la Sal', secretTitle: 'Cala de las Redes' },
  valle: { resident: 'Celia', observe: 'Óscar', social: 'Rocío', shop: 'Gabriela', inn: 'Abel', puzzle: 'La mesa compartida', secret: 'Cesta de las cartas', shopTitle: 'La Cesta', innTitle: 'Casa de los Manteles', secretTitle: 'Mirador de las Cartas' },
  sierra: { resident: 'Martín', observe: 'Petra', social: 'Nerea', shop: 'Ismael', inn: 'Aurora', puzzle: 'Mojón de los arrieros', secret: 'Arca del paso alto', shopTitle: 'El Zurrón', innTitle: 'Refugio de Pico Alto', secretTitle: 'Paso de las Cabras' },
  mascaras: { resident: 'Violeta', observe: 'Damián', social: 'Salvador', shop: 'Alba', inn: 'Pilar', puzzle: 'Atril de las máscaras', secret: 'Baúl del vestuario', shopTitle: 'La Máscara de Seda', innTitle: 'Posada del Telón', secretTitle: 'Patio del Vestuario' },
  castillo: { resident: 'Luz', observe: 'Berta', social: 'Vera', shop: 'Félix', inn: 'Irene', puzzle: 'El atril de las ocho llaves', secret: 'Arcón del archivo', shopTitle: 'El Escritorio', innTitle: 'Hospedería del Castillo', secretTitle: 'Archivo de las Voces' },
};
export const REGION_CAST = CAST;

// These tiles are authored beside each village's public gathering place.
const CONVERSATIONS: Record<RegionId, { resident: readonly [number, number]; toward: Direction }> = {
  alba: { resident: [14, 12], toward: 'right' },
  mercado: { resident: [10, 14], toward: 'right' },
  bosque: { resident: [10, 16], toward: 'down' },
  puerto: { resident: [23, 16], toward: 'right' },
  valle: { resident: [10, 13], toward: 'right' },
  sierra: { resident: [23, 13], toward: 'right' },
  mascaras: { resident: [14, 11], toward: 'right' },
  castillo: { resident: [22, 14], toward: 'right' },
};
const OPPOSITE: Record<Direction, Direction> = { up: 'down', down: 'up', left: 'right', right: 'left' };


function grid(w: number, h: number, fill: Tile): Tile[][] {
  return Array.from({ length: h }, () => Array<Tile>(w).fill(fill));
}
function patch(map: WorldMap, x: number, y: number, w: number, h: number, tile: Tile) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (map.tiles[j]?.[i]) map.tiles[j][i] = tile;
}
function put(map: WorldMap, type: Decoration['type'], x: number, y: number, shade?: number) { map.decor.push({ type, x, y, shade }); }
function points(map: WorldMap, type: Decoration['type'], coordinates: readonly (readonly [number, number])[]) { coordinates.forEach(([x, y], i) => put(map, type, x, y, i % 4)); }
function add(map: WorldMap, kind: TargetKind, id: string, name: string, x: number, y: number, extra: Partial<WorldTarget> = {}): WorldTarget {
  const target: WorldTarget = { kind, id, name, x, y, region: map.region, ...extra };
  map.targets.push(target);
  return target;
}
function road(map: WorldMap, route: [number, number][], thickness = 2, tile: Tile = 'road') {
  route.slice(1).forEach(([endX, endY], i) => {
    const [startX, startY] = route[i];
    if (endX === startX) patch(map, startX, Math.min(endY, startY), thickness, Math.abs(endY - startY) + thickness, tile);
    else patch(map, Math.min(endX, startX), startY, Math.abs(endX - startX) + thickness, thickness, tile);
  });
}
function entrance(map: WorldMap, b: Building, suffix: string, title: string) {
  map.buildings.push(b);
  const doorX = b.x + b.door;
  const doorY = b.y + b.h - 1;
  add(map, 'gate', `${map.id}-to-${map.id}-${suffix}`, title, doorX, doorY, { to: { map: `${map.id}-${suffix}`, x: 11, y: 12, facing: 'up' }, auto: true });
  patch(map, doorX, doorY + 1, 1, 2, 'road');
}
function routeGate(map: WorldMap, x: number, y: number, destination: Region, back = false) {
  add(map, 'gate', `${map.id}-to-${destination.id}`, destination.name, x, y, { to: { map: destination.id, x: back ? 31 : 4, y: 15, facing: back ? 'left' : 'right' }, auto: true });
}

function exterior(r: Region, index: number): WorldMap {
  const { id, name } = r;
  const c = CAST[id];
  const map: WorldMap = { id, name, region: id, width: 36, height: 26, tiles: grid(36, 26, 'grass'), decor: [], targets: [], buildings: [], interior: false };
  const tree: Decoration['type'] = id === 'bosque' || id === 'sierra' || id === 'castillo' ? 'pine' : id === 'puerto' ? 'palm' : 'tree';
  const colors = ['mercado', 'mascaras', 'castillo'].includes(id) ? 'cobble' : 'road';
  for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
    const value = (x * 127 + y * 97 + x * y * 43) % 61;
    if (value < 19 || x < 3 || y < 4 || y > 21 || x > 33) map.tiles[y][x] = 'detail';
  }
  if (id === 'alba') {
    road(map, [[0, 14], [8, 14], [8, 13], [23, 13], [23, 14], [34, 14]], 3);
    road(map, [[16, 7], [16, 23]], 3);
    road(map, [[7, 10], [7, 12], [11, 12], [11, 13]], 2);
    road(map, [[23, 11], [23, 13]], 2);
    patch(map, 13, 11, 7, 6, 'cobble');
    patch(map, 14, 10, 5, 1, 'cobble');
    patch(map, 14, 17, 5, 1, 'cobble');
    for (let y = 0; y < 26; y++) {
      const left = y < 8 ? 28 : y < 13 ? 29 : y < 19 ? 30 : y < 22 ? 27 : 25;
      patch(map, left, y, 2 + Number(y > 17), 1, 'water');
    }
    patch(map, 30, 14, 3, 3, 'bridge');
    entrance(map, { x: 6, y: 6, w: 7, h: 5, type: 'inn', door: 3 }, 'posada', c.innTitle);
    entrance(map, { x: 21, y: 6, w: 6, h: 6, type: 'shop', door: 2, shade: 1 }, 'tienda', c.shopTitle);
    map.buildings.push({ x: 3, y: 19, w: 5, h: 4, type: 'house', door: 2, shade: 2 }, { x: 23, y: 20, w: 4, h: 4, type: 'house', door: 1, shade: 3 }, { x: 13, y: 4, w: 3, h: 4, type: 'tower', door: 1 });
    points(map, 'tree', [[1, 6], [3, 7], [4, 11], [1, 11], [4, 18], [2, 24], [7, 23], [9, 21], [12, 25], [13, 20], [20, 22], [22, 24], [24, 18], [25, 12], [26, 5], [32, 8], [34, 10], [34, 20], [32, 22], [35, 25], [11, 4], [2, 3], [7, 3], [20, 4], [25, 2], [33, 4], [19, 19], [11, 17]]);
    points(map, 'pine', [[5, 4], [17, 4], [23, 4], [34, 5], [19, 24], [12, 22], [3, 23]]);
    points(map, 'flower', [[8, 11], [10, 11], [12, 12], [14, 9], [18, 9], [20, 11], [22, 12], [25, 11], [27, 13], [25, 18], [11, 19], [9, 17], [4, 17], [28, 17], [27, 19], [17, 19], [21, 18], [33, 13], [34, 17], [7, 17], [11, 22], [18, 6], [5, 6]]);
    points(map, 'bush', [[2, 8], [5, 11], [10, 8], [13, 8], [20, 7], [27, 7], [19, 7], [25, 16], [21, 17], [22, 21], [8, 22], [6, 20], [12, 20], [9, 18], [32, 19], [33, 12], [34, 23]]);
    points(map, 'fence', [[5, 12], [6, 12], [9, 12], [10, 12], [12, 8], [13, 8], [21, 12], [22, 12], [24, 12], [25, 12], [26, 12], [4, 21], [5, 21], [6, 21], [7, 21]]);
    points(map, 'planter', [[13, 13], [19, 13], [14, 16], [18, 16], [7, 10], [10, 10], [24, 11], [22, 11]]);
    points(map, 'post', [[12, 14], [20, 14], [16, 8], [18, 8], [29, 14], [32, 14], [29, 16], [32, 16]]);
    points(map, 'rock', [[5, 15], [24, 17], [27, 15], [8, 19], [26, 17], [4, 23], [32, 21], [12, 24], [27, 7]]);
    put(map, 'fountain', 16, 11);
    put(map, 'bunting', 8, 12);
    put(map, 'planter', 30, 13);
    points(map, 'crop', [[7, 18], [8, 18], [10, 19], [8, 20], [9, 20], [20, 20], [21, 20]]);
    put(map, 'arch', 33, 15);
  } else {
    road(map, [[0, 14], [9, 14], [9, 13], [25, 13], [25, 14], [34, 14]], 3, colors);
    road(map, [[16, 6], [16, 23]], 3, colors);
    road(map, [[8, 10], [8, 13], [24, 13], [24, 11]], 2, colors);
    patch(map, 13, 11, 7, 7, colors);
    if (id === 'puerto') {
      patch(map, 0, 17, 15, 9, 'sand');
      patch(map, 18, 18, 18, 8, 'sand');
      patch(map, 0, 20, 36, 6, 'water');
      patch(map, 22, 18, 13, 2, 'water');
      patch(map, 5, 18, 2, 6, 'bridge');
      patch(map, 16, 18, 3, 7, 'bridge');
      patch(map, 25, 17, 3, 6, 'bridge');
      points(map, 'boat', [[3, 22], [11, 24], [21, 22], [29, 24], [34, 20]]);
    }
    if (id === 'bosque') {
      patch(map, 1, 18, 5, 5, 'water');
      patch(map, 2, 17, 3, 1, 'water');
      patch(map, 2, 23, 3, 1, 'water');
      patch(map, 3, 19, 3, 1, 'bridge');
    }
    if (id === 'valle' || id === 'castillo') {
      for (let y = 0; y < 26; y++) patch(map, y < 8 ? 29 : y < 18 ? 30 : 28, y, 3, 1, 'water');
      patch(map, 30, 14, 3, 3, 'bridge');
    }
    if (id === 'mercado') {
      patch(map, 4, 8, 9, 11, 'cobble');
      patch(map, 18, 9, 12, 10, 'cobble');
      patch(map, 22, 3, 8, 5, 'sand');
    }
    if (id === 'mascaras') {
      patch(map, 9, 9, 15, 9, 'cobble');
      patch(map, 11, 10, 11, 7, 'rug');
    }
    if (id === 'sierra') {
      patch(map, 0, 1, 7, 9, 'sand');
      patch(map, 25, 2, 11, 7, 'sand');
      patch(map, 11, 20, 4, 5, 'sand');
      points(map, 'rock', [[3, 4], [5, 6], [4, 9], [28, 6], [32, 7], [24, 22], [13, 22], [19, 20], [31, 21]]);
    }
    entrance(map, { x: 6, y: 6, w: 7, h: 5, type: 'inn', door: 3 }, 'posada', c.innTitle);
    entrance(map, { x: 21, y: 6, w: 6, h: 6, type: 'shop', door: 2, shade: index % 3 }, 'tienda', c.shopTitle);
    map.buildings.push({ x: 13, y: 4, w: id === 'castillo' ? 8 : 5, h: 4, type: id === 'castillo' || id === 'mascaras' ? 'manor' : 'tower', door: 2, shade: 2 });
    if (id !== 'puerto') map.buildings.push({ x: 6, y: 19, w: 5, h: 4, type: 'house', door: 2, shade: 3 }, { x: 22, y: 19, w: 5, h: 4, type: 'house', door: 2 });
    points(map, tree, [[2, 6], [4, 7], [2, 10], [4, 12], [21, 4], [4, 18], [9, 18], [11, 20], [20, 18], [22, 22], [24, 4], [27, 7], [29, 6], [33, 8], [34, 11], [33, 18], [33, 23], [30, 23], [2, 24], [7, 3], [10, 4], [17, 3], [27, 3], [32, 4], [20, 23]]);
    if (id === 'bosque') points(map, 'tree', [[1, 3], [3, 4], [5, 4], [18, 5], [20, 6], [3, 22], [9, 24], [14, 23], [25, 24], [27, 19], [33, 20], [34, 5], [35, 4]]);
    points(map, 'flower', [[8, 11], [10, 11], [12, 12], [14, 9], [18, 9], [20, 11], [22, 12], [27, 13], [25, 18], [11, 19], [9, 17], [4, 17], [28, 17], [27, 19], [17, 19], [21, 18], [33, 13], [34, 17], [7, 17], [11, 22], [18, 6], [5, 6]]);
    points(map, 'bush', [[2, 8], [5, 11], [13, 8], [20, 7], [19, 7], [25, 16], [21, 17], [9, 18], [32, 19], [33, 12], [34, 23], [30, 10], [4, 20]]);
    points(map, 'post', [[12, 14], [20, 14], [16, 8], [18, 8], [5, 14], [30, 14], [30, 16]]);
    points(map, 'planter', [[13, 13], [19, 13], [14, 16], [18, 16], [7, 10], [10, 10], [24, 11], [22, 11]]);
    points(map, id === 'mercado' ? 'market' : id === 'mascaras' || id === 'castillo' ? 'banner' : 'fence', [[11, 12], [20, 12], [27, 13], [26, 17]]);
    put(map, id === 'mascaras' || id === 'sierra' || id === 'castillo' ? 'pedestal' : 'fountain', 16, 11);
    if (id === 'mercado' || id === 'mascaras' || id === 'valle') points(map, 'bunting', [[8, 12], [23, 17], [15, 9]]);
    if (id === 'mercado') points(map, 'market', [[5, 11], [6, 17], [8, 17], [10, 17], [21, 13], [28, 12], [31, 17]]);
    if (id === 'valle') points(map, 'crop', [[6, 11], [10, 12], [11, 12], [12, 12], [20, 19], [19, 20], [20, 20], [21, 20], [24, 17], [25, 17], [26, 17]]);
    if (id === 'sierra') points(map, 'cliff', [[2, 8], [3, 8], [4, 9], [28, 7], [29, 8], [30, 8], [31, 8], [32, 8], [33, 8], [12, 23], [13, 23], [14, 23]]);
    if (id === 'castillo') points(map, 'banner', [[13, 9], [19, 9], [7, 12], [23, 17], [11, 17], [28, 14]]);
    if (id === 'puerto') points(map, 'crate', [[5, 18], [6, 17], [25, 17], [28, 17]]);
    if (id !== 'castillo') put(map, 'arch', 33, 15);
    put(map, 'arch', 2, 15);
  }
  if (id === 'alba') add(map, 'mentor', 'alba-mentor', 'Inés', 17, 14, { facing: 'down' });
  const conversation = CONVERSATIONS[id];
  const [x, y] = conversation.resident;
  const [dx, dy] = DIRECTIONS[conversation.toward];
  add(map, 'resident', `${id}-resident`, c.resident, x, y, { facing: conversation.toward, speakingTo: `${id}-observe` });
  add(map, 'observe', `${id}-observe`, c.observe, x + dx, y + dy, { facing: OPPOSITE[conversation.toward], speakingTo: `${id}-resident` });
  if (id === 'castillo') {
    add(map, 'social', `${id}-social`, c.social, 19, 12, { facing: 'down' });
    add(map, 'master', 'castillo-master', 'Don Acacio', 19, 10, { facing: 'down', finalOnly: true });
  } else {
    add(map, 'social', `${id}-social`, c.social, 20, 16, { facing: 'right', speakingTo: `${id}-rival` });
    add(map, 'rival', `${id}-rival`, 'Luz', 21, 16, { facing: 'left', speakingTo: `${id}-social` });
  }
  add(map, 'puzzle', `${id}-puzzle`, c.puzzle, 16, 11);
  add(map, 'sign', `${id}-sign`, name, 12, 14);
  add(map, 'gate', `${id}-to-${id}-refugio`, c.secretTitle, 17, 23, { to: { map: `${id}-refugio`, x: 8, y: 10, facing: 'up' } });
  put(map, 'post', 17, 23, 3);
  if (index > 0) routeGate(map, 2, 15, REGIONS[index - 1], true);
  if (index < REGIONS.length - 1) routeGate(map, 33, 15, REGIONS[index + 1]);
  return map;
}

function interior(r: Region, suffix: 'posada' | 'tienda', outside: WorldMap): WorldMap {
  const c = CAST[r.id];
  const isInn = suffix === 'posada';
  const name = isInn ? c.innTitle : c.shopTitle;
  const id = `${r.id}-${suffix}`;
  const map: WorldMap = { id, name, region: r.id, width: 23, height: 15, tiles: grid(23, 15, 'wall'), decor: [], targets: [], buildings: [], interior: true };
  patch(map, 1, 3, 21, 11, 'floor');
  patch(map, 6, 8, 11, 4, 'rug');
  patch(map, 10, 12, 3, 2, 'rug');
  points(map, 'shelf', [[3, 4], [5, 4], [17, 4], [19, 4]]);
  points(map, 'lantern', [[2, 4], [8, 4], [14, 4], [20, 4]]);
  points(map, 'planter', [[2, 10], [20, 10]]);
  points(map, 'counter', [[9, 7], [10, 7], [11, 7], [12, 7], [13, 7]]);
  if (isInn) {
    points(map, 'bed', [[4, 6], [18, 6], [4, 9], [18, 9]]);
    points(map, 'table', [[6, 11], [16, 11]]);
  } else {
    points(map, 'crate', [[4, 6], [5, 6], [18, 7], [19, 7]]);
    points(map, 'table', [[5, 9], [17, 9]]);
  }
  const host = add(map, isInn ? 'inn' : 'shop', `${r.id}-${isInn ? 'inn' : 'shop'}`, isInn ? c.inn : c.shop, 11, 8, { facing: 'down' });
  if (isInn && (r.id === 'alba' || r.id === 'castillo')) {
    const name = r.id === 'alba' ? 'Luz' : c.observe;
    host.facing = 'right';
    host.speakingTo = name;
    map.guests = [{ name, x: 12, y: 8, facing: 'left', speakingTo: host.id }];
  }

  const origin = outside.targets.find((t) => t.to?.map === id);
  if (!origin) throw new Error(`Missing entrance for ${id}`);
  add(map, 'gate', `${id}-to-${r.id}`, r.name, 11, 13, { to: { map: r.id, x: origin.x, y: origin.y + 1, facing: 'down' }, auto: true });
  return map;
}

function hollow(r: Region): WorldMap {
  const c = CAST[r.id];
  const id = `${r.id}-refugio`;
  const map: WorldMap = { id, name: c.secretTitle, region: r.id, width: 17, height: 13, tiles: grid(17, 13, 'detail'), decor: [], targets: [], buildings: [], interior: false, hidden: true };
  patch(map, 3, 4, 11, 7, 'grass');
  patch(map, 7, 5, 3, 7, 'road');
  patch(map, 6, 4, 5, 3, 'cobble');
  if (r.id === 'puerto') patch(map, 1, 4, 4, 6, 'water');
  points(map, 'tree', [[1, 3], [3, 3], [5, 3], [7, 2], [9, 2], [11, 3], [13, 3], [15, 3], [1, 6], [2, 8], [15, 7], [14, 9], [3, 11], [13, 11]]);
  points(map, 'flower', [[4, 5], [6, 6], [11, 5], [11, 8], [6, 10], [10, 9], [4, 9], [12, 10]]);
  points(map, 'rock', [[5, 7], [12, 7], [3, 6], [13, 6]]);
  put(map, 'crate', 8, 5, 3);
  add(map, 'secret', `${r.id}-secret`, c.secret, 8, 5);
  add(map, 'gate', `${id}-to-${r.id}`, r.name, 8, 11, { to: { map: r.id, x: 17, y: 22, facing: 'up' }, auto: true });
  return map;
}

export const MAPS: Record<string, WorldMap> = {};
REGIONS.forEach((r, index) => {
  const outside = exterior(r, index);
  for (const map of [outside, interior(r, 'posada', outside), interior(r, 'tienda', outside), hollow(r)]) MAPS[map.id] = map;
});

const PEOPLE: readonly TargetKind[] = ['mentor', 'resident', 'observe', 'social', 'master', 'rival', 'shop', 'inn'];
export function isPerson(target: WorldTarget) { return PEOPLE.includes(target.kind); }
export function isTargetVisible(target: WorldTarget, state?: WorldState) { return !target.finalOnly || Boolean(state?.finalBossVisible); }

export function isWalkable(map: WorldMap, x: number, y: number, state?: WorldState): boolean {
  const tile = map.tiles[y]?.[x];
  if (!tile || x < 1 || y < 1 || x >= map.width - 1 || y >= map.height - 1 || tile === 'water' || tile === 'wall') return false;
  const target = map.targets.find((t) => t.x === x && t.y === y && isTargetVisible(t, state));
  if (target) return target.kind === 'gate';
  if (map.guests?.some((guest) => guest.x === x && guest.y === y)) return false;
  if (map.buildings.some((b) => x >= b.x && x < b.x + b.w && y >= b.y + 1 && y < b.y + b.h)) return false;
  return !map.decor.some((d) => d.x === x && d.y === y && ['tree', 'pine', 'palm', 'fountain', 'fence', 'planter', 'bed', 'table', 'shelf', 'counter', 'market', 'pedestal', 'boat', 'cliff'].includes(d.type));
}

export function getInteraction(position: Position, state?: WorldState): WorldTarget | undefined {
  const map = MAPS[position.map] ?? MAPS.alba;
  const [dx, dy] = DIRECTIONS[position.facing];
  const targets = map.targets.filter((target) => isTargetVisible(target, state));
  return targets.find((t) => t.x === position.x + dx && t.y === position.y + dy)
    ?? targets.find((t) => t.x === position.x && t.y === position.y)
    ?? targets.find((t) => Math.abs(t.x - position.x) + Math.abs(t.y - position.y) === 1);
}

