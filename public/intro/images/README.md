# Intro images

Add your intro photos to this folder. Reference them in `IMAGE_PATHS` in `src/components/EventIntro.tsx` using public URLs such as:

```ts
const IMAGE_PATHS = [
  "/intro/images/image-01.jpg",
  "/intro/images/image-02.jpg",
];
```

Supported formats include `.jpg`, `.jpeg`, `.png`, and `.webp`. The URL starts with `/intro/images/` because files in this folder are served from the site root.
