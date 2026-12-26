export const flattenContextos = (contextosDisponibles = []) => {
    const contextosAplanados = [];
    (contextosDisponibles || []).forEach((contexto) => {
        const entidadId = contexto.tipo === 'ADMINISTRADORA'
            ? contexto.administradora?.id
            : contexto.tipo === 'TORRE'
                ? contexto.zona?.id
                : contexto.conjunto?.id;
        const entidadNombre = contexto.tipo === 'ADMINISTRADORA'
            ? contexto.administradora?.nombre
            : contexto.tipo === 'TORRE'
                ? contexto.zona?.nombre
                : contexto.conjunto?.nombre;
        (contexto.perfilesDisponibles || []).forEach((perfil) => {
            contextosAplanados.push({
                tipo: contexto.tipo,
                entidadId,
                entidadNombre,
                perfilId: perfil.id,
                perfilNombre: perfil.nombre
            });
        });
    });
    return contextosAplanados;
};
