import { Form, Head, usePage } from '@inertiajs/react';
import Awning from '@/components/awning';
import Field from '@/components/field';
import StoreScene from '@/components/store-scene';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { store } from '@/routes/login';

export default function Login() {
    const { name } = usePage().props;

    return (
        // Side by side on a wide screen, stacked on a tall one. The limits keep the store sign in view.
        <div className="min-h-svh sm:landscape:grid sm:landscape:grid-cols-[min(55%,120svh)_minmax(0,1fr)]">
            <Head title="Log in" />

            <StoreScene
                name={name}
                className="block aspect-5/4 w-full sm:landscape:sticky sm:landscape:top-0 sm:landscape:aspect-auto sm:landscape:h-svh"
            />

            <div className="relative -mt-5 flex flex-col overflow-hidden rounded-t-2xl bg-card sm:landscape:mt-0 sm:landscape:rounded-none">
                <Awning className="hidden h-5 shrink-0 sm:landscape:block" />
                <main className="mx-auto grid w-full max-w-md flex-1 content-center gap-8 px-6 py-10 lg:py-16">
                    <header className="grid gap-3">
                        <h1 className="text-4xl leading-tight font-medium lg:text-5xl">
                            Tuloy po kayo
                        </h1>
                        <p className="text-lg text-muted-foreground">
                            Log in to open {name}
                        </p>
                    </header>

                    <Form
                        {...store.form()}
                        resetOnError={['password']}
                        className="grid gap-6"
                    >
                        {({ errors, processing }) => (
                            <>
                                <Field
                                    label="Username"
                                    name="username"
                                    autoComplete="username"
                                    autoCapitalize="none"
                                    spellCheck={false}
                                    autoFocus
                                    required
                                    error={errors.username}
                                />
                                <Field
                                    label="Password"
                                    name="password"
                                    type="password"
                                    autoComplete="current-password"
                                    required
                                    error={errors.password}
                                />
                                <Label className="flex h-6 items-center gap-3 text-base font-normal">
                                    <Checkbox name="remember" />
                                    Keep me logged in
                                </Label>
                                <Button
                                    type="submit"
                                    disabled={processing}
                                    className="h-13 text-base"
                                >
                                    {processing && <Spinner />}
                                    Log in
                                </Button>
                            </>
                        )}
                    </Form>

                    <p className="border-t pt-6 text-muted-foreground">
                        Forgot your password? Ask the store admin to set a new
                        one
                    </p>
                </main>
            </div>
        </div>
    );
}
