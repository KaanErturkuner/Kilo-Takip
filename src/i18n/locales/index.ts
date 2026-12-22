import type { Bundle } from '..';
import account from './account';
import aiConsent from './aiconsent';
import app from './app';
import body from './body';
import common from './common';
import diet from './diet';
import dietData from './dietData';
import home from './home';
import injury from './injury';
import labReview from './labReview';
import locale from './locale';
import mini from './mini';
import native from './native';
import sport from './sport';
import water from './water';
import weightv2 from './weightv2';
import dietv2 from './dietv2';
import homev2 from './homev2';
import restv2 from './restv2';
import dietsetupv2 from './dietsetupv2';
import sportv2 from './sportv2';
import revize from './revize';

/**
 * Bütün alan sözlükleri. Yeni bir alan dosyası eklenince buraya da yazılır.
 * Her dosya kendi önekini kullanır (`diet.`, `sport.` …); iki dosya aynı
 * anahtarı tanımlarsa sonra gelen kazanır, bu yüzden önekler çakışmamalı.
 */
export const LOCALE_BUNDLES: Bundle[] = [
  common,
  locale,
  injury,
  labReview,
  account,
  aiConsent,
  app,
  home,
  water,
  diet,
  dietData,
  sport,
  body,
  mini,
  native,
  weightv2,
  dietv2,
  homev2,
  restv2,
  dietsetupv2,
  sportv2,
  revize,
];
