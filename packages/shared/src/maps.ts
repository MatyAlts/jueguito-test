import rotonda from "../maps/rotonda.barrio.json";
import pasaje from "../maps/pasaje.barrio.json";
import {validateMap} from "./map-validation.js";
export const builtinMaps=[validateMap(rotonda),validateMap(pasaje)];
