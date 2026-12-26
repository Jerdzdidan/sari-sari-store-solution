import type { ComponentProps } from 'react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Props = ComponentProps<'input'> & {
    label: string;
    name: string;
    hint?: string;
    error?: string;
};

export default function Field({
    label,
    name,
    hint,
    error,
    type,
    ...props
}: Props) {
    const input = {
        ...props,
        id: name,
        name,
        'aria-invalid': Boolean(error),
        'aria-describedby': error || hint ? `${name}-help` : undefined,
    };

    return (
        <div className="grid content-start gap-2">
            <Label htmlFor={name}>{label}</Label>
            {type === 'password' ? (
                <PasswordInput {...input} />
            ) : (
                <Input type={type} {...input} />
            )}
            {error ? (
                <InputError id={`${name}-help`} message={error} />
            ) : (
                hint && (
                    <p
                        id={`${name}-help`}
                        className="text-sm text-muted-foreground"
                    >
                        {hint}
                    </p>
                )
            )}
        </div>
    );
}
