import { useState } from 'react';
import { validate } from '../utils/validators.js';

export function useForm(initial, schema, onSubmit) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (name, value) => { setValues((v) => ({ ...v, [name]: value })); setErrors((e) => ({ ...e, [name]: '' })); };
  const bind = (name) => ({ name, value: values[name] ?? '', error: errors[name], onChange: (e) => set(name, e.target.value) });
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (busy) return;
    const found = validate(values, schema);
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await onSubmit(values);
    } catch (e) {
      setFormError(e.message);
      if (e.fields) setErrors(e.fields);
    } finally {
      setBusy(false);
    }
  };
  return { values, errors, formError, busy, set, bind, handleSubmit, setValues };
}
