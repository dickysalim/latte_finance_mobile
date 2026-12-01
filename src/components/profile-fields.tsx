import { limits, typedName, typedUsername, clean, type FieldErrors, type ProfileField } from '@/lib/validation';
import { PasswordFields } from './password-fields';
import { TextField } from './text-field';

type Props = {
  values: Record<ProfileField, string>;
  errors: FieldErrors<ProfileField>;
  set: (field: ProfileField, filter?: (text: string) => string) => (text: string) => void;
  onSubmit: () => void;
};

/** What every new account is asked: username, name and the password twice. */
export function ProfileFields({ values, errors, set, onSubmit }: Props) {
  return (
    <>
      <TextField
        label="Username"
        value={values.username}
        onChangeText={set('username', typedUsername)}
        error={errors.username}
        hint="Lowercase letters, numbers, . and _. 3 to 20 characters."
        maxLength={limits.username}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username-new"
        textContentType="username"
      />
      <TextField
        label="Name"
        value={values.name}
        hint="Letters only, 2 to 50 characters."
        maxLength={limits.name}
        onChangeText={set('name', typedName)}
        error={errors.name}
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
      />
      <PasswordFields
        password={values.password}
        repeat={values.repeat}
        onPassword={set('password')}
        onRepeat={set('repeat')}
        passwordError={errors.password}
        repeatError={errors.repeat}
        username={clean(values.username)}
        onSubmit={onSubmit}
      />
    </>
  );
}
