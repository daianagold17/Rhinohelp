# RhinoHelp - Asistente de Estudio para Rhinoceros 8

RhinoHelp es una plataforma educativa diseñada para ayudar a estudiantes a dominar Rhinoceros 8. Incluye una biblioteca completa de comandos, una guía de interfaz interactiva y un asistente virtual impulsado por IA (Gemini).

## Características Principales

- **Biblioteca de Comandos:** Más de 100 comandos organizados por categorías con descripciones, consejos y quices.
- **Asistente Virtual (Rhini):** Un chatbot inteligente que responde dudas específicas sobre modelado en Rhino 3D.
- **Guía de Interfaz:** Explicación detallada de los elementos clave de la interfaz de Rhino 8.
- **Feedback:** Sistema para que los usuarios envíen sus opiniones y sugerencias.

## Requisitos Previos

- Node.js (versión 18 o superior)
- npm (incluido con Node.js)
- Una clave de API de Google Gemini

## Instalación

1. Clona este repositorio o descarga los archivos.
2. Abre una terminal en la carpeta del proyecto.
3. Instala las dependencias:
   ```bash
   npm install
   ```

## Configuración

1. Crea un archivo `.env` en la raíz del proyecto basado en `.env.example`.
2. Agrega tu clave de API de Gemini:
   ```env
   GEMINI_API_KEY=tu_clave_aqui
   ```

## Ejecución en Desarrollo

Para iniciar el servidor de desarrollo:
```bash
npm run dev
```
La aplicación estará disponible en `http://localhost:3000` (o el puerto que indique la terminal).

## Construcción para Producción

Para generar los archivos listos para producción:
```bash
npm run build
```
Los archivos se generarán en la carpeta `dist/`.

## Tecnologías Utilizadas

- **React:** Biblioteca para la interfaz de usuario.
- **TypeScript:** Lenguaje de programación con tipado estático.
- **Tailwind CSS:** Framework de utilidades CSS para el diseño.
- **Vite:** Herramienta de construcción rápida para el frontend.
- **Google Generative AI SDK:** Para la integración con Gemini.
- **Lucide React:** Set de iconos.
- **Framer Motion:** Para animaciones fluidas.
- **Fuse.js:** Para búsqueda difusa en la biblioteca de comandos.
- **React Markdown:** Para renderizar las respuestas del asistente.

---
Desarrollado para facilitar el aprendizaje de diseño y modelado 3D.
