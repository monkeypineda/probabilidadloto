# Números del Super Premio

Página con el último sorteo del Loto Super Premio de Honduras, jugadas sugeridas y premio neto (menos 10%).

GitHub revisa los resultados las noches de sorteo y cada mañana. Si hay cambios, guarda `public/datos.json`. La página lo lee directo de GitHub, así que Netlify no vuelve a publicar ni gasta créditos.
Fuente de los números: yelu.hn. Si cambia su diseño, hay que ajustar `scripts/actualizar.mjs`; GitHub avisa por correo si no responde.

El premio se escribe a mano: **Actions → Actualizar resultados → Run workflow**, y en la casilla va el de la jugada sencilla.

Las sugerencias no aumentan la probabilidad de ganar: cada jugada tiene 1 en 1,107,568.
