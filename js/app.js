const URL_PRODUCTOS = "db/productos.json";
const STORAGE_CARRITO = "carritoPizzeriaFinal";
const STORAGE_CHECKOUT = "checkoutPizzeriaFinal";
const COSTO_ENVIO = 2000;

const DESCUENTOS = {
  efectivo: 0.15,
  transferencia: 0.1,
  tarjeta: 0
};

const DATOS_INICIALES = {
  nombre: "Juan Perez",
  telefono: "11 5555 5555",
  direccion: "Av. Corrientes 1234",
  entrega: "delivery",
  pago: "efectivo"
};

let productos = [];
let carrito = [];
let datosCheckout = DATOS_INICIALES;

const contenedorProductos = document.getElementById("contenedor-productos");
const estadoCarga = document.getElementById("estado-carga");
const listaCarrito = document.getElementById("lista-carrito");
const outSubtotal = document.getElementById("out-subtotal");
const outEnvio = document.getElementById("out-envio");
const outDescuento = document.getElementById("out-descuento");
const outTotal = document.getElementById("out-total");
const btnVaciar = document.getElementById("btn-vaciar");
const btnFinalizar = document.getElementById("btn-finalizar");
const resumenFinal = document.getElementById("resumen-final");
const formCheckout = document.getElementById("form-checkout");
const inputNombre = document.getElementById("input-nombre");
const inputTelefono = document.getElementById("input-telefono");
const inputDireccion = document.getElementById("input-direccion");
const selectEntrega = document.getElementById("select-entrega");
const selectPago = document.getElementById("select-pago");

function formatearMoneda(valor) {
  return "$" + valor.toLocaleString("es-AR");
}

function mostrarToast(texto, color) {
  if (typeof Toastify !== "function") {
    return;
  }

  Toastify({
    text: texto,
    duration: 2200,
    gravity: "top",
    position: "right",
    stopOnFocus: true,
    style: {
      background: color
    }
  }).showToast();
}

function recuperarCarrito() {
  const carritoGuardado = localStorage.getItem(STORAGE_CARRITO);

  if (!carritoGuardado) {
    return [];
  }

  try {
    const datos = JSON.parse(carritoGuardado);

    if (!Array.isArray(datos)) {
      return [];
    }

    const carritoRecuperado = [];

    for (let i = 0; i < datos.length; i++) {
      const item = datos[i];

      if (item && item.id && item.nombre && item.precio && item.cantidad) {
        carritoRecuperado.push({
          id: Number(item.id),
          nombre: item.nombre,
          precio: Number(item.precio),
          cantidad: Number(item.cantidad)
        });
      }
    }

    return carritoRecuperado;
  } catch (error) {
    return [];
  }
}

function guardarCarrito() {
  localStorage.setItem(STORAGE_CARRITO, JSON.stringify(carrito));
}

function recuperarCheckout() {
  const checkoutGuardado = localStorage.getItem(STORAGE_CHECKOUT);

  if (!checkoutGuardado) {
    return {
      nombre: DATOS_INICIALES.nombre,
      telefono: DATOS_INICIALES.telefono,
      direccion: DATOS_INICIALES.direccion,
      entrega: DATOS_INICIALES.entrega,
      pago: DATOS_INICIALES.pago
    };
  }

  try {
    const datos = JSON.parse(checkoutGuardado);
    const entregaGuardada =
      datos.entrega === "delivery" || datos.entrega === "retiro"
        ? datos.entrega
        : DATOS_INICIALES.entrega;
    const pagoGuardado =
      datos.pago === "efectivo" || datos.pago === "transferencia" || datos.pago === "tarjeta"
        ? datos.pago
        : DATOS_INICIALES.pago;

    return {
      nombre: datos.nombre || DATOS_INICIALES.nombre,
      telefono: datos.telefono || DATOS_INICIALES.telefono,
      direccion: datos.direccion || DATOS_INICIALES.direccion,
      entrega: entregaGuardada,
      pago: pagoGuardado
    };
  } catch (error) {
    return {
      nombre: DATOS_INICIALES.nombre,
      telefono: DATOS_INICIALES.telefono,
      direccion: DATOS_INICIALES.direccion,
      entrega: DATOS_INICIALES.entrega,
      pago: DATOS_INICIALES.pago
    };
  }
}

function guardarCheckout() {
  localStorage.setItem(STORAGE_CHECKOUT, JSON.stringify(datosCheckout));
}

function obtenerTextoPago() {
  if (datosCheckout.pago === "efectivo") {
    return "Efectivo";
  }

  if (datosCheckout.pago === "transferencia") {
    return "Transferencia";
  }

  return "Tarjeta";
}

function precargarFormulario() {
  inputNombre.value = datosCheckout.nombre;
  inputTelefono.value = datosCheckout.telefono;
  inputDireccion.value = datosCheckout.direccion;
  selectEntrega.value = datosCheckout.entrega;
  selectPago.value = datosCheckout.pago;
}

function obtenerDatosFormulario() {
  return {
    nombre: inputNombre.value.trim(),
    telefono: inputTelefono.value.trim(),
    direccion: inputDireccion.value.trim(),
    entrega: selectEntrega.value,
    pago: selectPago.value
  };
}

function sincronizarCarritoConCatalogo() {
  const carritoActualizado = [];

  for (let i = 0; i < carrito.length; i++) {
    let productoActual = null;

    for (let j = 0; j < productos.length; j++) {
      if (productos[j].id === carrito[i].id) {
        productoActual = productos[j];
      }
    }

    if (productoActual) {
      carritoActualizado.push({
        id: productoActual.id,
        nombre: productoActual.nombre,
        precio: productoActual.precio,
        cantidad: carrito[i].cantidad
      });
    }
  }

  carrito = carritoActualizado;
  guardarCarrito();
}

function renderProductos() {
  contenedorProductos.innerHTML = "";

  for (let i = 0; i < productos.length; i++) {
    const producto = productos[i];
    const article = document.createElement("article");

    article.className = "tarjeta-producto";
    article.innerHTML = `
      <h3>${producto.nombre}</h3>
      <p class="tipo-producto">${producto.categoria}</p>
      <p class="precio-producto">${formatearMoneda(producto.precio)}</p>
      <div class="acciones-producto">
        <input class="input-cantidad" type="number" min="1" value="1" />
        <button class="btn btn-agregar" data-id="${producto.id}" type="button">Agregar al carrito</button>
      </div>
    `;

    contenedorProductos.appendChild(article);
  }
}

function cargarProductos() {
  estadoCarga.textContent = "Cargando productos...";

  fetch(URL_PRODUCTOS)
    .then(function(response) {
      if (!response.ok) {
        throw new Error("No se pudo leer el archivo de productos.");
      }

      return response.json();
    })
    .then(function(data) {
      productos = data;
      sincronizarCarritoConCatalogo();
      renderProductos();
      renderCarrito();
      actualizarTotales();
    })
    .catch(function() {
      contenedorProductos.innerHTML =
        '<p class="mensaje-vacio">No se pudieron cargar los productos.</p>';
      estadoCarga.textContent = "Ocurrio un error al cargar el catalogo.";
    })
    .finally(function() {
      if (productos.length > 0) {
        estadoCarga.textContent = "";
      }
    });
}

function agregarAlCarrito(idProducto, cantidad) {
  let productoElegido = null;

  for (let i = 0; i < productos.length; i++) {
    if (productos[i].id === idProducto) {
      productoElegido = productos[i];
    }
  }

  if (!productoElegido) {
    return;
  }

  let itemExistente = null;

  for (let i = 0; i < carrito.length; i++) {
    if (carrito[i].id === idProducto) {
      itemExistente = carrito[i];
    }
  }

  if (itemExistente) {
    itemExistente.cantidad += cantidad;
  } else {
    carrito.push({
      id: productoElegido.id,
      nombre: productoElegido.nombre,
      precio: productoElegido.precio,
      cantidad: cantidad
    });
  }

  guardarCarrito();
  renderCarrito();
  actualizarTotales();
  mostrarToast("Producto agregado al carrito.", "linear-gradient(to right, #1d976c, #4caf50)");
}

function renderCarrito() {
  listaCarrito.innerHTML = "";

  if (carrito.length === 0) {
    listaCarrito.innerHTML =
      '<li class="item-carrito"><p class="mensaje-vacio">Todavia no agregaste productos.</p></li>';
    return;
  }

  for (let i = 0; i < carrito.length; i++) {
    const item = carrito[i];
    const li = document.createElement("li");
    const subtotalItem = item.precio * item.cantidad;

    li.className = "item-carrito";
    li.innerHTML = `
      <div>
        <strong>${item.nombre}</strong>
        <span>Cantidad: ${item.cantidad}</span>
        <span>Subtotal: ${formatearMoneda(subtotalItem)}</span>
      </div>
      <button class="btn btn-eliminar" data-id="${item.id}" type="button">Eliminar</button>
    `;

    listaCarrito.appendChild(li);
  }
}

function eliminarDelCarrito(idProducto) {
  carrito = carrito.filter(function(item) {
    return item.id !== idProducto;
  });

  guardarCarrito();
  renderCarrito();
  actualizarTotales();
  mostrarToast("Producto eliminado del carrito.", "linear-gradient(to right, #b31217, #e52d27)");
}

function vaciarCarrito() {
  carrito = [];
  guardarCarrito();
  renderCarrito();
  actualizarTotales();
  mostrarToast("Carrito vaciado.", "linear-gradient(to right, #5f5f5f, #8a8a8a)");
}

function calcularTotal() {
  let subtotal = 0;

  for (let i = 0; i < carrito.length; i++) {
    subtotal += carrito[i].precio * carrito[i].cantidad;
  }

  let envio = 0;

  if (datosCheckout.entrega === "delivery" && subtotal > 0) {
    envio = COSTO_ENVIO;
  }

  const descuento = subtotal * DESCUENTOS[datosCheckout.pago];
  const total = subtotal + envio - descuento;

  return {
    subtotal: subtotal,
    envio: envio,
    descuento: descuento,
    total: total
  };
}

function actualizarTotales() {
  const totales = calcularTotal();

  outSubtotal.textContent = formatearMoneda(totales.subtotal);
  outEnvio.textContent = formatearMoneda(totales.envio);
  outDescuento.textContent = formatearMoneda(totales.descuento);
  outTotal.textContent = formatearMoneda(totales.total);
}

function guardarDatosDelCheckout() {
  datosCheckout = obtenerDatosFormulario();
  guardarCheckout();
  actualizarTotales();
}

function validarCheckout() {
  const datos = obtenerDatosFormulario();

  if (datos.nombre === "" || datos.telefono === "") {
    if (typeof Swal === "object") {
      Swal.fire({
        icon: "warning",
        title: "Completa los datos",
        text: "Ingresa al menos nombre y telefono para continuar."
      });
    }

    return false;
  }

  if (datos.entrega === "delivery" && datos.direccion === "") {
    if (typeof Swal === "object") {
      Swal.fire({
        icon: "warning",
        title: "Falta la direccion",
        text: "Si elegis delivery, tenes que escribir una direccion."
      });
    }

    return false;
  }

  return true;
}

function mostrarResumenCompra(totales) {
  let detalleProductos = "";

  for (let i = 0; i < carrito.length; i++) {
    detalleProductos +=
      "<li>" +
      carrito[i].nombre +
      " x" +
      carrito[i].cantidad +
      " - " +
      formatearMoneda(carrito[i].precio * carrito[i].cantidad) +
      "</li>";
  }

  const textoEntrega =
    datosCheckout.entrega === "delivery" ? "Delivery" : "Retiro en el local";

  resumenFinal.innerHTML = `
    <h3>Compra realizada</h3>
    <p><strong>Cliente:</strong> ${datosCheckout.nombre}</p>
    <p><strong>Telefono:</strong> ${datosCheckout.telefono}</p>
    <p><strong>Direccion:</strong> ${datosCheckout.direccion || "No informada"}</p>
    <p><strong>Entrega:</strong> ${textoEntrega}</p>
    <p><strong>Pago:</strong> ${obtenerTextoPago()}</p>
    <p><strong>Total final:</strong> ${formatearMoneda(totales.total)}</p>
    <ul>${detalleProductos}</ul>
  `;
}

function finalizarCompra() {
  if (carrito.length === 0) {
    if (typeof Swal === "object") {
      Swal.fire({
        icon: "info",
        title: "Carrito vacio",
        text: "Agrega productos antes de finalizar la compra."
      });
    }

    return;
  }

  if (!validarCheckout()) {
    return;
  }

  datosCheckout = obtenerDatosFormulario();
  guardarCheckout();

  const totales = calcularTotal();

  const confirmarCompra = typeof Swal === "object"
    ? Swal.fire({
        title: "Confirmar compra",
        html: `Total final: <strong>${formatearMoneda(totales.total)}</strong>`,
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Comprar",
        cancelButtonText: "Seguir viendo"
      })
    : Promise.resolve({ isConfirmed: true });

  confirmarCompra.then(function(result) {
    if (!result.isConfirmed) {
      return;
    }

    mostrarResumenCompra(totales);
    carrito = [];
    guardarCarrito();
    renderCarrito();
    actualizarTotales();

    if (typeof Swal === "object") {
      Swal.fire({
        icon: "success",
        title: "Compra realizada",
        text: "Tu pedido fue registrado correctamente."
      });
    }
  });
}

function manejarClickEnProductos(event) {
  const botonAgregar = event.target.closest(".btn-agregar");

  if (!botonAgregar) {
    return;
  }

  const tarjeta = botonAgregar.closest(".tarjeta-producto");
  const inputCantidad = tarjeta.querySelector(".input-cantidad");
  const cantidad = Number(inputCantidad.value);
  const idProducto = Number(botonAgregar.dataset.id);

  if (!Number.isInteger(cantidad) || cantidad < 1) {
    if (typeof Swal === "object") {
      Swal.fire({
        icon: "warning",
        title: "Cantidad invalida",
        text: "Ingresa una cantidad mayor o igual a 1."
      });
    }

    inputCantidad.value = 1;
    return;
  }

  agregarAlCarrito(idProducto, cantidad);
  inputCantidad.value = 1;
}

function manejarClickEnCarrito(event) {
  const botonEliminar = event.target.closest(".btn-eliminar");

  if (!botonEliminar) {
    return;
  }

  eliminarDelCarrito(Number(botonEliminar.dataset.id));
}

function iniciarApp() {
  carrito = recuperarCarrito();
  datosCheckout = recuperarCheckout();

  precargarFormulario();
  guardarCheckout();
  renderCarrito();
  actualizarTotales();
  cargarProductos();

  contenedorProductos.addEventListener("click", manejarClickEnProductos);
  listaCarrito.addEventListener("click", manejarClickEnCarrito);
  btnVaciar.addEventListener("click", vaciarCarrito);
  btnFinalizar.addEventListener("click", finalizarCompra);
  formCheckout.addEventListener("input", guardarDatosDelCheckout);
  formCheckout.addEventListener("change", guardarDatosDelCheckout);
}

document.addEventListener("DOMContentLoaded", iniciarApp);
