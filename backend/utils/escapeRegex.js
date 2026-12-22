// Екранує спецсимволи, щоб назви на кшталт "P!nk (Live)" чи "[bsdu]" не ламали пошук
module.exports = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
