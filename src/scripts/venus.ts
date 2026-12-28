import data from '../data/venusEphemeris.json';
import { planet } from './planet';

export const { ingresses, retrogrades, signAt, isRetrograde, YEAR_FROM, YEAR_TO } = planet(data);
