import * as Yup from 'yup';
import { ru } from '@/i18n/ru';

const m = ru.admin.validation;

/** Число из поля ввода (строка) с понятным сообщением вместо «NaN» */
const numberIn = (min: number, max: number) =>
  Yup.number().typeError(m.number).required(m.required).min(min, m.range(min, max)).max(max, m.range(min, max));

export const trackSchema = Yup.object({
  title: Yup.string().trim().required(m.required).max(150, m.tooLong(150)),
  artistName: Yup.string().trim().required(m.required).max(100, m.tooLong(100)),
  albumTitle: Yup.string().trim().max(150, m.tooLong(150)),
  genre: Yup.string().required(m.genre),
  durationSec: numberIn(1, 6 * 3600),
  bpm: numberIn(30, 300),
  energy: numberIn(0, 1),
  danceability: numberIn(0, 1),
  acousticness: numberIn(0, 1),
  audioUrl: Yup.string().trim().max(2000),
  coverUrl: Yup.string().trim().max(2000),
});

export const artistSchema = Yup.object({
  name: Yup.string().trim().required(m.required).max(100, m.tooLong(100)),
  bio: Yup.string().trim().max(2000, m.tooLong(2000)),
  imageUrl: Yup.string().trim().max(2000),
});

export const albumSchema = Yup.object({
  title: Yup.string().trim().required(m.required).max(150, m.tooLong(150)),
  artistId: Yup.string().required(m.artist),
  year: Yup.number()
    .typeError(m.number)
    .integer(m.number)
    .min(0, m.year)
    .max(new Date().getFullYear() + 1, m.year)
    .required(m.required),
  coverUrl: Yup.string().trim().max(2000),
});
