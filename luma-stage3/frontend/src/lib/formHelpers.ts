import type { FormikProps } from 'formik';

/** Общие свойства MUI TextField для поля Formik (значение, ошибка, подсказка) */
export function textFieldProps<V extends object>(formik: FormikProps<V>, name: keyof V & string) {
  const error = formik.errors[name];
  const touched = formik.touched[name];
  const message = touched && typeof error === 'string' ? error : undefined;
  return {
    name,
    value: String(formik.values[name] ?? ''),
    onChange: formik.handleChange,
    onBlur: formik.handleBlur,
    error: message !== undefined,
    helperText: message ?? ' ',
    fullWidth: true,
  } as const;
}
