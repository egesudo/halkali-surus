/*
 Halkali / 1. Karadut Sokak oyun haritasi veri sorgusu
 Merkez: 41.035503, 28.796936
 Yaklasik kapsama: merkezden ~900 m'lik dikdortgen alan.
 Overpass bbox sirasi: south, west, north, east.
 Cikti OSM JSON'dur; dogrudan GeoJSON degildir.
*/
[out:json][timeout:90];
(
  way["highway"](41.0274,28.7861,41.0436,28.8078);
  relation["highway"](41.0274,28.7861,41.0436,28.8078);

  way["building"](41.0274,28.7861,41.0436,28.8078);
  relation["building"](41.0274,28.7861,41.0436,28.8078);

  nwr["amenity"](41.0274,28.7861,41.0436,28.8078);
  nwr["shop"](41.0274,28.7861,41.0436,28.8078);
  nwr["leisure"](41.0274,28.7861,41.0436,28.8078);
  nwr["landuse"](41.0274,28.7861,41.0436,28.8078);
  nwr["public_transport"](41.0274,28.7861,41.0436,28.8078);
  nwr["railway"](41.0274,28.7861,41.0436,28.8078);
  nwr["natural"](41.0274,28.7861,41.0436,28.8078);
);
out geom;
