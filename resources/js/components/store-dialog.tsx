import Field from '@/components/field';
import type { DialogState } from '@/components/form-dialog';
import FormDialog from '@/components/form-dialog';
import { passwordHint } from '@/lib/utils';
import { store as add, update } from '@/routes/stores';
import type { Store } from '@/types';

export default function StoreDialog({
    store,
    ...state
}: DialogState & { store?: Store }) {
    return (
        <FormDialog
            {...state}
            title={store ? 'Edit store' : 'Add store'}
            description={
                store
                    ? undefined
                    : 'It starts empty, with one admin who can add the staff'
            }
            form={store ? update.form(store.id) : add.form()}
            submitLabel={store ? 'Save changes' : 'Add store'}
        >
            {(errors) => (
                <>
                    <Field
                        label="Store name"
                        name="name"
                        defaultValue={store?.name}
                        placeholder="Tindahan ni Aling Nena"
                        maxLength={255}
                        autoComplete="off"
                        required
                        error={errors.name}
                    />
                    {!store && (
                        <>
                            <Field
                                label="Name of the admin"
                                name="admin_name"
                                maxLength={255}
                                autoComplete="off"
                                required
                                error={errors.admin_name}
                            />
                            <Field
                                label="Username"
                                name="username"
                                maxLength={50}
                                autoComplete="off"
                                autoCapitalize="none"
                                spellCheck={false}
                                required
                                hint="Letters, numbers, dashes and underscores. No two people can share one, even in different stores"
                                error={errors.username}
                            />
                            <Field
                                label="Password"
                                name="password"
                                type="password"
                                autoComplete="new-password"
                                required
                                hint={passwordHint}
                                error={errors.password}
                            />
                        </>
                    )}
                </>
            )}
        </FormDialog>
    );
}
