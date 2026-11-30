# Compilación y ejecución

## Requisitos previos

- [Node.js](https://nodejs.org/) (versión LTS recomendada)
- [pnpm](https://pnpm.io/) instalado globalmente

```bash
npm install -g pnpm
```

## Instalación

Instala las dependencias del proyecto:

```bash
pnpm install
```

## Modo desarrollo

Inicia el servidor de desarrollo con recarga automática:

```bash
pnpm run dev
```

## Compilación para producción

```bash
pnpm run build
```

## Vista previa de la compilación

```bash
pnpm run preview
```

## Comandos útiles

| Comando          | Descripción                          |
| ---------------- | ------------------------------------ |
| `pnpm install`   | Instala las dependencias             |
| `pnpm run dev`   | Inicia el servidor de desarrollo     |
| `pnpm run build` | Genera la versión de producción      |
| `pnpm run preview` | Previsualiza la build local        |
