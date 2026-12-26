import Field from '@/components/field';
import type { DialogState } from '@/components/form-dialog';
import FormDialog from '@/components/form-dialog';
import { passwordHint } from '@/lib/utils';
import { update } from '@/routes/password';

export default function PasswordDialog(state: DialogState) {
    return (
        <FormDialog
            {...state}
            title="Change password"
            description="Your other phones and computers will be logged out"
            form={update.form()}
            submitLabel="Change password"
        >
            {(errors) => (
                <>
                    <Field
                        label="Current password"
                        name="current_password"
                        type="password"
                        autoComplete="current-password"
                        required
                        error={errors.current_password}
                    />
                    <Field
                        label="New password"
                        name="password"
                        type="password"
                        autoComplete="new-password"
                        required
                        hint={passwordHint}
                        error={errors.password}
                    />
                </>
            )}
        </FormDialog>
    );
}
