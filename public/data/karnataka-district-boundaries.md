# Karnataka district boundary data

The map's downloadable [GeoJSON](./karnataka-district-boundaries.geojson) is derived from the **low-resolution** Karnataka district collection in the pinned [`vardhan-maps` 0.19.0 package](https://www.npmjs.com/package/vardhan-maps/v/0.19.0), specifically `dist/karnataka-G4J6QCUK.js` (source comment: `src/data/generated/districts/low/karnataka.js`). The package source is available at [unpkg](https://unpkg.com/vardhan-maps@0.19.0/dist/karnataka-G4J6QCUK.js). The package release was published on 2 October 2026; the source does not state the underlying OSM extract date.

The file is a 31-feature GeoJSON `FeatureCollection`, with district `Polygon` geometry and source properties `name` and `state`. GeoJSON coordinates use longitude/latitude (WGS 84 / CRS84). This is approximate, low-resolution, OSM-derived geography for a prototype map; it is not survey-grade or an authoritative administrative boundary dataset. It is kept separate from the demonstration-risk records and is used only for neutral district display and selection.

## Catalog name crosswalk

The map associates each source feature with the stable ID in `src/data/karnataka-districts.ts`. These are source-name mappings, not assertions that an official district name changed:

| Package feature name | Catalog display name | Mapping note |
| --- | --- | --- |
| Bengaluru North | Bengaluru Rural | **Provisional source-name crosswalk.** The catalog retains Bengaluru Rural; this does not claim an official rename or establish that the polygons are equivalent. |
| Chikkaballapura | Chikkaballapur | Source/catalog spelling difference. |
| Coorg | Kodagu | Source/catalog name difference. |
| Mysuru District | Mysuru | Source includes a suffix. |
| Shimoga | Shivamogga | Source/catalog name difference. |
| Yadgir | Yadgiri | Source/catalog spelling difference. |

The other feature names map directly to the catalog by their district names. Review the provisional Bengaluru mapping against an authoritative boundary source before using these polygons for any purpose beyond prototype selection.

## Attribution and license

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived boundary data is made available under the [Open Data Commons Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Attribution and share-alike obligations apply to this database and derived databases. The package's code license does not replace the geometry's ODbL terms.
