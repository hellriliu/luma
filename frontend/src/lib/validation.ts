import * as Yup from 'yup';
import { ru } from '@/i18n/ru';

const email = Yup.string().trim().required(ru.forms.emailRequired).email(ru.forms.emailInvalid);

const newPassword = Yup.string()
  .required(ru.forms.passwordRequired)
  .min(8, ru.forms.passwordShort)
  .matches(/\p{L}/u, ru.forms.passwordWeak)
  .matches(/\d/, ru.forms.passwordWeak);

export const loginSchema = Yup.object({
  email,
  password: Yup.string().required(ru.forms.passwordRequired),
});

export const registerSchema = Yup.object({
  displayName: Yup.string()
    .trim()
    .required(ru.forms.nameRequired)
    .min(2, ru.forms.nameShort)
    .max(50, ru.forms.nameLong),
  email,
  password: newPassword,
  confirmPassword: Yup.string()
    .required(ru.forms.passwordRequired)
    .oneOf([Yup.ref('password')], ru.forms.passwordsMismatch),
  favoriteGenre: Yup.string(),
  consent: Yup.boolean().oneOf([true], ru.forms.consentRequired).required(ru.forms.consentRequired),
});

export const resetSchema = Yup.object({ email });

export const profileSchema = Yup.object({
  displayName: Yup.string()
    .trim()
    .required(ru.forms.nameRequired)
    .min(2, ru.forms.nameShort)
    .max(50, ru.forms.nameLong),
  favoriteGenre: Yup.string(),
});
