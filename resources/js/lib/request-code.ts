/**
 * One code for each form, so the server saves it once even when it is sent again.
 * Not randomUUID, because that one is missing on an http address.
 */
export const newRequestCode = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
        byte.toString(16).padStart(2, '0'),
    ).join('');
