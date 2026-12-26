import { usePage } from '@inertiajs/react';
import Field from '@/components/field';
import type { DialogState } from '@/components/form-dialog';
import FormDialog from '@/components/form-dialog';
import InputError from '@/components/input-error';
import { passwordHint } from '@/lib/utils';
import { store, update } from '@/routes/staff';
import type { User } from '@/types';

const roles = [
    {
        value: 'staff',
        title: 'Staff',
        description: 'Sells, and records utang and stock changes',
    },
    {
        value: 'admin',
        title: 'Admin',
        description:
            'Also sees costs and profit, edits products and manages accounts',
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
                        <fieldset className="grid gap-3 sm:grid-cols-2">
                            <legend className="mb-2 text-sm leading-none font-medium">
                                Role
                            </legend>
                            {roles.map(({ value, title, description }) => (
                                <label
                                    key={value}
                                    className="flex cursor-pointer gap-3 rounded-lg border p-4 transition-colors hover:bg-muted has-checked:border-primary has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
                                >
                                    <input
                                        type="radio"
                                        name="role"
                                        value={value}
                                        defaultChecked={
                                            value === (staff?.role ?? 'staff')
                                        }
                                        className="size-5 shrink-0 accent-primary outline-none"
                                    />
                                    <span className="grid content-start gap-1 text-sm">
                                        <span className="font-medium">
                                            {title}
                                        </span>
                                        <span className="text-muted-foreground">
                                            {description}
                                        </span>
                                    </span>
                                </label>
                            ))}
                            <InputError message={errors.role} />
                        </fieldset>
                    )}
                </>
            )}
        </FormDialog>
    );
}
