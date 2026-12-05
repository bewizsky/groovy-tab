import {defineConfig} from 'vite';
export default defineConfig({build:{outDir:'extension',emptyOutDir:false,lib:{entry:'src/desktop.jsx',name:'GroovyTab',formats:['iife'],fileName:()=>'groovy.js'},minify:true},define:{'process.env.NODE_ENV':'"production"'}});
