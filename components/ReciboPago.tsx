// components/ReciboPago.tsx
'use client'

interface DatosRecibo {
  folio: string;
  fecha: string;
  cliente: { nombre: string; telefono: string | null };
  costoTotal: number;
  saldoAnterior: number;
  montoAbonado: number;
  nuevoSaldo: number;
  metodoPago: string;
}

function escaparHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return entities[character] || character
  })
}

export default function ReciboPago({
  datos,
  onClose,
  titulo = 'Pago Registrado',
}: {
  datos: DatosRecibo;
  onClose: () => void;
  titulo?: string;
}) {
  const imprimir = () => {
    const ventana = window.open('', '_blank', 'width=400,height=600');
    if (!ventana) return;

    const folio = escaparHtml(datos.folio);
    const nombre = escaparHtml(datos.cliente.nombre);
    const telefono = datos.cliente.telefono ? escaparHtml(datos.cliente.telefono) : '';
    const metodoPago = escaparHtml(datos.metodoPago);
    const fechaFormateada = new Date(datos.fecha).toLocaleString('es-MX', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });

    // HTML completamente reestructurado para máxima compatibilidad con impresoras térmicas
    const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Recibo ${folio}</title>
<style>
  @page {
    size: 58mm auto;
    margin: 0;
    padding: 0;
  }
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }
  body {
    width: 56mm;
    margin: 0 auto;
    padding: 3mm 2mm;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 12px;
    font-weight: bold;
    color: #000;
    background: #fff;
    line-height: 1.4;
  }
  .centro { text-align: center; }
  .negro { color: #000; }
  .grande { font-size: 14px; }
  .mediano { font-size: 12px; }
  .pequeno { font-size: 10px; }
  .linea {
    border-top: 1px dashed #000;
    margin: 3mm 0;
  }
  .fila {
    display: flex;
    justify-content: space-between;
    margin: 1mm 0;
  }
  .titulo {
    font-size: 13px;
    text-transform: uppercase;
    margin-bottom: 2mm;
  }
  .total-box {
    border-top: 1px dashed #000;
    border-bottom: 1px dashed #000;
    padding: 2mm 0;
    margin: 3mm 0;
  }
  .total-box .fila {
    font-size: 13px;
  }
  .barcode {
    font-family: 'Courier New', monospace;
    font-size: 11px;
    letter-spacing: 2px;
    margin-top: 3mm;
  }
  .aviso {
    border: 1px solid #000;
    padding: 2mm;
    margin: 3mm 0;
    text-align: center;
    font-size: 10px;
    line-height: 1.3;
  }
  .aviso-titulo {
    font-size: 10px;
    text-transform: uppercase;
    margin-bottom: 1mm;
  }
</style>
</head>
<body>
  <div class="centro">
    <div class="grande"><strong>TRAMITES VISA</strong></div>
    <div class="grande"><strong>TIJUANA</strong></div>
    <div class="pequeno" style="margin-top: 2mm;">RECIBO DE PAGO</div>
  </div>
  
  <div class="linea"></div>
  
  <div class="fila">
    <span class="pequeno">Folio:</span>
    <span class="pequeno"><strong>${folio}</strong></span>
  </div>
  <div class="fila">
    <span class="pequeno">Fecha:</span>
    <span class="pequeno">${fechaFormateada}</span>
  </div>
  
  <div class="linea"></div>
  
  <div class="titulo">Cliente</div>
  <div style="word-wrap: break-word; margin-bottom: 2mm;">
    <strong>${nombre}</strong>
  </div>
  ${telefono ? `
  <div class="fila">
    <span class="pequeno">Tel:</span>
    <span class="pequeno">${telefono}</span>
  </div>
  ` : ''}
  
  <div class="linea"></div>
  
  <div class="titulo">Detalle</div>
  <div class="fila">
    <span class="pequeno">Costo total:</span>
    <span class="pequeno">$${datos.costoTotal.toLocaleString()}</span>
  </div>
  <div class="fila">
    <span class="pequeno">Saldo anterior:</span>
    <span class="pequeno">$${datos.saldoAnterior.toLocaleString()}</span>
  </div>
  <div class="fila">
    <span class="pequeno">Metodo pago:</span>
    <span class="pequeno">${metodoPago}</span>
  </div>
  
  <div class="total-box">
    <div class="fila">
      <span><strong>ABONADO:</strong></span>
      <span><strong>$${datos.montoAbonado.toLocaleString()}</strong></span>
    </div>
  </div>
  
  <div class="fila">
    <span class="pequeno">Saldo restante:</span>
    <span class="pequeno"><strong>$${datos.nuevoSaldo.toLocaleString()}</strong></span>
  </div>
  
  ${datos.nuevoSaldo <= 0 ? '<div class="centro" style="margin-top: 3mm;"><strong>*** LIQUIDADO ***</strong></div>' : ''}
  
  <div class="aviso">
    <div class="aviso-titulo"><strong>Aviso importante</strong></div>
    <div>Por políticas de la empresa, una vez realizado el pago no hay devoluciones.</div>
  </div>

  <div class="linea"></div>
  
  <div class="centro pequeno">
    <div>Gracias por su preferencia</div>
    <div style="margin-top: 1mm;">Este documento es su comprobante</div>
    <div class="barcode">||||| ${folio} |||||</div>
  </div>
</body>
</html>`;

    ventana.document.write(html);
    ventana.document.close();
    
    setTimeout(() => {
      ventana.focus();
      ventana.print();
    }, 500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
      <div className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl relative">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-rose-500"
        >
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="text-center mb-6">
          <div className="inline-flex p-4 bg-emerald-100 rounded-full mb-3">
            <svg className="h-8 w-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter">{titulo}</h3>
          <p className="text-xs font-bold text-slate-500 mt-1">Folio: {datos.folio}</p>
        </div>

        <div className="bg-slate-50 rounded-2xl p-5 space-y-2 text-sm mb-6">
          <div className="flex justify-between">
            <span className="text-slate-500 font-bold">Cliente:</span>
            <span className="font-black text-slate-800">{datos.cliente.nombre}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 font-bold">Monto abonado:</span>
            <span className="font-black text-emerald-600">${datos.montoAbonado.toLocaleString()}</span>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-2">
            <span className="text-slate-500 font-bold">Saldo restante:</span>
            <span className={`font-black ${datos.nuevoSaldo <= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              ${datos.nuevoSaldo.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="flex gap-3">
          <button 
            onClick={onClose}
            className="flex-1 bg-slate-100 text-slate-700 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition"
          >
            Cerrar
          </button>
          <button 
            onClick={imprimir}
            className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-indigo-700 transition shadow-lg flex items-center justify-center gap-2"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            Imprimir
          </button>
        </div>
      </div>
    </div>
  );
}