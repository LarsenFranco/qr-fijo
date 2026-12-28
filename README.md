# QR Fijo

[Usar el generador](https://larsenfranco.github.io/qr-fijo/)

Web estática en español para generar códigos QR de enlaces HTTP y HTTPS. El navegador genera la matriz, la renderiza y la decodifica con jsQR. La descarga solo se habilita si la lectura coincide con el enlace ingresado.

## Uso

1. Copiá el enlace completo, incluidos los parámetros de acceso de Google Drive.
2. Elegí un color oscuro. Para documentos, conservá el contraste negro sobre blanco y el margen de cuatro módulos o más.
3. Descargá el SVG vectorial para imprenta o el PNG de 1024, 2048 o 4096 px. El valor inicial es 2048 px con corrección H.
4. Probá el documento impreso con un celular y una cuenta con los permisos previstos.

El QR codifica la URL directamente. Sigue funcionando aunque esta web desaparezca, siempre que el destino continúe disponible. Si actualizás un PDF en Drive, usá **Administrar versiones → Subir nueva versión** para conservar el enlace.

## Privacidad y límites

- La aplicación funciona en memoria. No guarda enlaces, no usa analítica ni consulta el destino. El botón Pegar lee el portapapeles únicamente al pulsarlo.
- El HTML compilado incluye las dependencias, las licencias y la tipografía Manrope. Su política de seguridad bloquea conexiones de red desde la aplicación.
- La verificación local comprueba el contenido codificado. La disponibilidad, los permisos de Drive, la autenticidad y la legibilidad sobre papel requieren controles independientes.
- Cualquiera que vea el QR puede obtener el enlace. Evitá incluir credenciales y restringí los permisos de los documentos privados.

## Desarrollo

Usá Node.js 24 y npm. Las pruebas requieren Chrome instalado.

```sh
npm ci
npm run dev
npm test
```

Para generar una copia autónoma ejecutá `npm run build` y abrí `dist/index.html`. Funciona también desde el sistema de archivos sin un servidor.

## Publicación

El workflow de GitHub Pages ejecuta la compilación y las pruebas con Playwright en cada push a `main`. Solo publica `dist/` si pasan. Para repetir las pruebas contra el sitio publicado ejecutá lo siguiente.

```sh
SITE_URL=https://larsenfranco.github.io/qr-fijo/ npx playwright test
```
