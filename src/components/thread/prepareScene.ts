export async function prepareScene<T>(module: Promise<T>) {
  const [scene] = await Promise.all([
    module,
    import('./threadLight').then(light => light.prepareThreadLight()),
  ]);
  // All three renderers share the lighting promise. Build each in a separate
  // task so the browser can paint the loader and process image decodes between
  // context creation, geometry preparation and shader compilation.
  await new Promise<void>(resolve => window.setTimeout(resolve, 0));
  return scene;
}
