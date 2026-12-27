import { usePage } from '@inertiajs/react';
import Field from '@/components/field';
import type { DialogState } from '@/components/form-dialog';
import FormDialog from '@/components/form-dialog';
import RadioCards from '@/components/radio-cards';
import { passwordHint } from '@/lib/utils';
import { store, update } from '@/routes/staff';
import type { User } from '@/types';

const roles = [
    {
        value: 'staff',
        title: 'Staff',
        description: 'Serves customers, and records utang and stock changes',
    },
    {
        value: 'admin',
        title: 'Admin',
        description:
            'Also sees costs and profit, edits products and prices, and manages accounts',
    },
];

export default function StaffDialog({
    staff,
    storeId,
    ...state
}: DialogState & { staff?: User; storeId?: number }) {
    const isSelf = staff?.id === usePage().props.auth.user.id;

    return (
        <FormDialog
            {...state}
            title={staff ? 'Edit account' : 'Add account'}
            form={staff ? update.form(staff.id) : store.form()}
            submitLabel={staff ? 'Save changes' : 'Add account'}
        >
            {(errors) => (
                <>
                    {storeId && (
                        <input type="hidden" name="store_id" value={storeId} />
                    )}
                    <Field
                        label="Name"
                        name="name"
                        defaultValue={staff?.name}
                        maxLength={255}
                        autoComplete="off"
                        required
                        error={errors.name}
                    />
                    <Field
                        label="Username"
                        name="username"
                        defaultValue={staff?.username}
                        maxLength={50}
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        required
                        hint="Letters, numbers, dashes and underscores"
                        error={errors.username}
                    />
                    <Field
                        label="Password"
                        name="password"
                        type="password"
                        autoComplete="new-password"
                        required={!staff}
                        hint={
                            staff
                                ? `Leave blank to keep the current one. ${passwordHint}`
                                : passwordHint
                        }
                        error={errors.password}
                    />
                    {!isSelf && (
                        <RadioCards
                            legend="Role"
                            name="role"
                            defaultValue={staff?.role ?? 'staff'}
                            options={roles}
                            error={errors.role}
                        />
                    )}
                </>
            )}
        </FormDialog>
    );
}
