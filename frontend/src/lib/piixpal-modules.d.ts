// piixpal's engine ("piixpal/core") and single-component files ("piixpal/c/<name>") ship without
// type declarations. They only register the <piix-*> custom elements and window.Piixpal,
// so nothing is imported from them.
declare module "piixpal/core";
declare module "piixpal/c/*";
