import { Router } from 'express';
import * as auth from '../controllers/auth.js';
import * as chatbot from '../controllers/chatbot.js';
import * as conocimiento from '../controllers/conocimiento.js';
import * as estadisticas from '../controllers/estadisticas.js';
import * as imagenes from '../controllers/imagenes.js';
import * as pedidos from '../controllers/pedidos.js';
import * as productos from '../controllers/productos.js';
import * as salud from '../controllers/salud.js';
import * as usuarios from '../controllers/usuarios.js';
import { autenticar, exigirAdmin } from '../middlewares/auth.js';
import { limitarLogin, limitarMensajes } from '../middlewares/rate-limit.js';
import { recibirImagen } from '../middlewares/subida.js';

const router = Router();

router.get('/salud', salud.salud);

router.post('/auth/login', limitarLogin, auth.login);
router.get('/auth/yo', autenticar, auth.yo);
router.post('/auth/password', autenticar, auth.cambiarPassword);

router.get('/productos', productos.listar);
router.get('/productos/:id', productos.obtener);
router.post('/productos', autenticar, productos.crear);
router.put('/productos/:id', autenticar, productos.actualizar);
router.patch('/productos/:id', autenticar, productos.cambiarCampos);
router.delete('/productos/:id', autenticar, productos.eliminar);
router.post('/imagenes', autenticar, recibirImagen, imagenes.subir);

router.post('/pedidos', pedidos.crear);
router.get('/pedidos', autenticar, pedidos.listar);
router.patch('/pedidos/:id', autenticar, pedidos.cambiarEstado);
router.delete('/pedidos/:id', autenticar, pedidos.eliminar);

router.get('/conocimiento', autenticar, conocimiento.listar);
router.post('/conocimiento', autenticar, conocimiento.crear);
router.put('/conocimiento/:id', autenticar, conocimiento.actualizar);
router.delete('/conocimiento/:id', autenticar, conocimiento.eliminar);

router.get('/estadisticas', autenticar, estadisticas.resumen);

router.get('/usuarios', autenticar, exigirAdmin, usuarios.listar);
router.post('/usuarios', autenticar, exigirAdmin, usuarios.crear);
router.put('/usuarios/:id', autenticar, exigirAdmin, usuarios.actualizar);
router.delete('/usuarios/:id', autenticar, exigirAdmin, usuarios.eliminar);

router.get('/chat/estado', chatbot.estado);
router.get('/chat/mensajes', autenticar, chatbot.historial);
router.post('/chat', limitarMensajes, chatbot.conversar);

export default router;
