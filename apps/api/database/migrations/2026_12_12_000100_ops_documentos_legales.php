<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Documentos legales de GestionCarnica (términos del servicio y política de privacidad): son de la plataforma, no de
 * una empresa. La consola los redacta y publica; la página los muestra en /terminos y /privacidad.
 *  - legal_documents: cada cambio es una versión nueva (borrador → publicada → reemplazada). Una publicada no se
 *    modifica nunca: solo se reemplaza por otra, para poder demostrar qué texto aceptó cada empresa. Hay una sola
 *    publicada por tipo. Mientras no la revise el abogado, la página la muestra como borrador.
 *  - legal_acceptances: qué versión aceptó cada registro, cuándo, desde qué IP y navegador. Solo inserción.
 * Las primeras versiones salen de los borradores de la documentación 2.5, con los plazos que hoy usa el sistema.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::unprepared(<<<'SQL'
            CREATE TABLE IF NOT EXISTS legal_documents (
                id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
                kind varchar(12) NOT NULL,
                version integer NOT NULL,
                title varchar(160) NOT NULL,
                body_html text NOT NULL DEFAULT '',
                change_summary varchar(300),
                status varchar(12) NOT NULL DEFAULT 'DRAFT',
                legal_reviewed boolean NOT NULL DEFAULT false,
                reviewed_at timestamptz,
                reviewed_by uuid,
                published_at timestamptz,
                published_by uuid,
                replaced_at timestamptz,
                lock_version integer NOT NULL DEFAULT 0,
                created_by uuid,
                updated_by uuid,
                created_at timestamptz NOT NULL DEFAULT now(),
                updated_at timestamptz NOT NULL DEFAULT now(),
                CONSTRAINT legal_documents_kind_check CHECK (kind IN ('TERMS', 'PRIVACY')),
                CONSTRAINT legal_documents_version_check CHECK (version >= 1),
                CONSTRAINT legal_documents_title_check CHECK (btrim(title) <> ''),
                CONSTRAINT legal_documents_status_check CHECK (status IN ('DRAFT', 'PUBLISHED', 'REPLACED')),
                CONSTRAINT legal_documents_published_check CHECK (status = 'DRAFT' OR published_at IS NOT NULL),
                CONSTRAINT legal_documents_replaced_check CHECK (status <> 'REPLACED' OR replaced_at IS NOT NULL),
                CONSTRAINT legal_documents_reviewed_check CHECK (NOT legal_reviewed OR reviewed_at IS NOT NULL),
                CONSTRAINT legal_documents_version_unique UNIQUE (kind, version)
            );
            -- Una sola versión publicada por tipo.
            CREATE UNIQUE INDEX IF NOT EXISTS legal_documents_una_publicada ON legal_documents (kind) WHERE status = 'PUBLISHED';
            -- Y un solo borrador por tipo: la versión que se está preparando.
            CREATE UNIQUE INDEX IF NOT EXISTS legal_documents_un_borrador ON legal_documents (kind) WHERE status = 'DRAFT';

            -- Lo publicado no cambia: ni su texto, ni su título, ni su número; y no vuelve a borrador.
            CREATE OR REPLACE FUNCTION legal_documents_inmutable() RETURNS trigger LANGUAGE plpgsql AS $$
            BEGIN
                IF TG_OP = 'DELETE' THEN
                    IF OLD.status <> 'DRAFT' THEN
                        RAISE EXCEPTION 'Un documento legal publicado no se borra: se reemplaza por una versión nueva.' USING ERRCODE = 'P0001';
                    END IF;
                    RETURN OLD;
                END IF;
                IF OLD.status <> 'DRAFT' AND (NEW.title IS DISTINCT FROM OLD.title OR NEW.body_html IS DISTINCT FROM OLD.body_html
                        OR NEW.kind IS DISTINCT FROM OLD.kind OR NEW.version IS DISTINCT FROM OLD.version) THEN
                    RAISE EXCEPTION 'Un documento legal publicado no se modifica: crea una versión nueva.' USING ERRCODE = 'P0001';
                END IF;
                IF OLD.status = 'REPLACED' AND NEW.status <> 'REPLACED' OR OLD.status = 'PUBLISHED' AND NEW.status = 'DRAFT' THEN
                    RAISE EXCEPTION 'Una versión publicada o reemplazada no vuelve atrás.' USING ERRCODE = 'P0001';
                END IF;
                RETURN NEW;
            END $$;
            DROP TRIGGER IF EXISTS legal_documents_inmutable ON legal_documents;
            CREATE TRIGGER legal_documents_inmutable BEFORE UPDATE OR DELETE ON legal_documents FOR EACH ROW EXECUTE FUNCTION legal_documents_inmutable();

            CREATE TABLE IF NOT EXISTS legal_acceptances (
                id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
                document_id uuid NOT NULL REFERENCES legal_documents (id) ON DELETE RESTRICT,
                kind varchar(12) NOT NULL,
                version integer NOT NULL,
                signup_id uuid REFERENCES tenant_signups (id) ON DELETE SET NULL,
                email varchar(255) NOT NULL,
                ip varchar(45),
                user_agent varchar(200),
                context varchar(20) NOT NULL DEFAULT 'SIGNUP',
                accepted_at timestamptz NOT NULL DEFAULT now(),
                CONSTRAINT legal_acceptances_context_check CHECK (context IN ('SIGNUP'))
            );
            CREATE INDEX IF NOT EXISTS legal_acceptances_registro ON legal_acceptances (signup_id);
            CREATE INDEX IF NOT EXISTS legal_acceptances_documento ON legal_acceptances (document_id, accepted_at DESC);

            REVOKE TRUNCATE ON legal_documents, legal_acceptances FROM aycha_app;
            REVOKE UPDATE, DELETE ON legal_acceptances FROM aycha_app;
            SQL);

        $ahora = now();
        foreach ([['TERMS', 'Términos y condiciones del servicio', self::TERMINOS], ['PRIVACY', 'Política de privacidad', self::PRIVACIDAD]] as [$tipo, $titulo, $html]) {
            if (! DB::table('legal_documents')->where('kind', $tipo)->exists()) {
                DB::table('legal_documents')->insert([
                    'kind' => $tipo, 'version' => 1, 'title' => $titulo, 'body_html' => $html, 'status' => 'PUBLISHED', 'legal_reviewed' => false,
                    'change_summary' => 'Primera versión, tomada del borrador de la documentación 2.5. Pendiente de revisión legal.',
                    'published_at' => $ahora, 'created_at' => $ahora, 'updated_at' => $ahora,
                ]);
            }
        }
    }

    public function down(): void
    {
        DB::unprepared('DROP TABLE IF EXISTS legal_acceptances; DROP TABLE IF EXISTS legal_documents; DROP FUNCTION IF EXISTS legal_documents_inmutable();');
    }

    private const TERMINOS = <<<'HTML'
        <p>[RAZÓN SOCIAL DEL TITULAR], RUC [RUC], con domicilio en [DIRECCIÓN], Lima, Perú («GestionCarnica», «nosotros»).</p>
        <h2>1. El servicio</h2>
        <p>GestionCarnica es un software de gestión en línea para empresas del rubro cárnico (pedidos, ventas, inventario, producción, reparto, caja, contabilidad y comprobantes electrónicos), que se usa por internet mediante una suscripción. Estos términos se aplican a la empresa que crea la cuenta («el Cliente») y a las personas a quienes el Cliente da acceso («Usuarios»).</p>
        <h2>2. Cuenta y acceso</h2>
        <ul>
        <li>Quien crea la cuenta declara tener facultades para obligar a la empresa titular del RUC registrado.</li>
        <li>El Cliente es responsable de quiénes tienen acceso, de los roles que asigna y de que cada Usuario cuide su contraseña. Recomendamos activar el segundo factor de autenticación para los roles de gerencia, administración y contabilidad.</li>
        <li>Podemos suspender un acceso si detectamos uso indebido, intentos de vulnerar la seguridad o riesgo para otros clientes.</li>
        </ul>
        <h2>3. Prueba gratuita</h2>
        <p>La cuenta empieza con una prueba gratuita de 14 días, sin tarjeta. Al terminar, la cuenta queda en modo de solo lectura: el Cliente puede consultar y exportar su información, pero no registrar operaciones nuevas hasta elegir un plan.</p>
        <h2>4. Planes, precios y pago</h2>
        <ul>
        <li>Los planes, sus límites (usuarios, marcas, locales) y precios mensuales se muestran en «Mi cuenta → Suscripción». Los precios incluyen IGV salvo que se indique lo contrario.</li>
        <li>El pago es mensual y por adelantado, con cargo recurrente a través de Mercado Pago. Emitiremos el comprobante electrónico correspondiente a cada pago.</li>
        <li>Si un cobro no se puede realizar, la cuenta sigue funcionando 7 días; después queda en solo lectura hasta regularizar el pago.</li>
        <li>Podemos cambiar los precios avisando con al menos [30] días de anticipación. El cambio se aplica desde el siguiente periodo.</li>
        </ul>
        <h2>5. Cancelación</h2>
        <p>El Cliente puede cancelar los cobros en cualquier momento desde «Suscripción». El plan sigue activo hasta el final del periodo pagado; no hay reembolsos por periodos parciales, salvo lo que disponga la ley. Tras la cancelación, conservamos los datos 90 días para que el Cliente pueda exportarlos o reactivar la cuenta; luego se eliminan, salvo lo que debamos guardar por obligación legal.</p>
        <h2>6. Datos del Cliente</h2>
        <ul>
        <li>Los datos que el Cliente registra (clientes, productos, ventas, personal, etc.) son del Cliente. Los tratamos solo para prestar el servicio, según la <a href="/privacidad">Política de privacidad</a> y, para los datos personales de terceros, como encargado del tratamiento por cuenta del Cliente.</li>
        <li>Cada empresa ve solo su información. Hacemos copias de seguridad diarias.</li>
        <li>El Cliente puede pedir una exportación completa de sus datos en formato legible por máquina.</li>
        </ul>
        <h2>7. Comprobantes electrónicos</h2>
        <p>El Cliente es el emisor de sus comprobantes ante SUNAT y responsable de la veracidad de la información, de sus obligaciones tributarias y de contratar el Operador de Servicios Electrónicos (OSE) o proveedor que elija (por ejemplo Nubefact). GestionCarnica envía los comprobantes al proveedor configurado por el Cliente y muestra su respuesta. Mientras no haya un proveedor configurado, los envíos son simulados y no tienen validez tributaria.</p>
        <h2>8. Disponibilidad y soporte</h2>
        <p>Buscamos que el servicio esté disponible [99,5 %] del tiempo mensual, sin contar mantenimientos programados avisados con anticipación. El soporte se atiende en [CORREO DE SOPORTE] en horario [HORARIO].</p>
        <h2>9. Uso aceptable</h2>
        <p>No está permitido usar el servicio para actividades ilícitas, cargar software malicioso, intentar acceder a datos de otras empresas, hacer pruebas de carga o de seguridad sin autorización escrita, ni revender el servicio sin acuerdo previo.</p>
        <h2>10. Propiedad intelectual</h2>
        <p>El software, su diseño y su documentación son de GestionCarnica. La suscripción da al Cliente un derecho de uso no exclusivo e intransferible mientras esté vigente.</p>
        <h2>11. Responsabilidad</h2>
        <p>El servicio se presta con diligencia razonable. En la medida permitida por la ley, nuestra responsabilidad total frente al Cliente se limita al monto pagado por el Cliente en los [12] meses anteriores al hecho. No respondemos por lucro cesante ni por daños causados por información incorrecta registrada por el Cliente, por fallas de terceros (OSE, SUNAT, pasarela de pago, proveedores de internet) o por accesos con credenciales del Cliente.</p>
        <h2>12. Cambios a estos términos</h2>
        <p>Podemos actualizar estos términos. Avisaremos por correo y dentro de la aplicación con al menos [15] días de anticipación cuando el cambio sea relevante. Cada versión queda numerada y con su fecha de publicación.</p>
        <h2>13. Ley y jurisdicción</h2>
        <p>Estos términos se rigen por las leyes de la República del Perú. Las controversias se someterán a [los jueces y tribunales del Distrito Judicial de Lima Cercado / arbitraje de la Cámara de Comercio de Lima].</p>
        <h2>14. Contacto</h2>
        <p>[CORREO DE SOPORTE] · [TELÉFONO] · [DIRECCIÓN]. Libro de Reclamaciones virtual: [ENLACE].</p>
        HTML;

    private const PRIVACIDAD = <<<'HTML'
        <p>Conforme a la Ley N.º 29733, Ley de Protección de Datos Personales, y su Reglamento.</p>
        <h2>1. Quién es responsable</h2>
        <p>[RAZÓN SOCIAL DEL TITULAR], RUC [RUC], domicilio en [DIRECCIÓN], Lima («GestionCarnica»). Contacto para temas de datos personales: [CORREO DE PRIVACIDAD].</p>
        <h2>2. Dos tipos de datos</h2>
        <ul>
        <li><strong>Datos de la cuenta</strong> (titular: GestionCarnica): nombre, correo, cargo y empresa de quienes crean la cuenta o reciben acceso; datos de facturación de la suscripción; registros técnicos de acceso (fecha, IP, navegador).</li>
        <li><strong>Datos que registra el Cliente</strong> (titular: la empresa Cliente; GestionCarnica actúa como <em>encargado del tratamiento</em>): datos de sus clientes, proveedores, repartidores y personal (por ejemplo nombres, documentos de identidad, direcciones de entrega, teléfonos y, si el Cliente usa planillas, datos laborales). Tratamos estos datos solo según las instrucciones del Cliente y para prestarle el servicio.</li>
        </ul>
        <h2>3. Para qué usamos los datos de la cuenta</h2>
        <ul>
        <li>Crear y administrar la cuenta, autenticar a los Usuarios y proteger el acceso (incluido el segundo factor).</li>
        <li>Cobrar la suscripción y emitir los comprobantes del servicio.</li>
        <li>Dar soporte y enviar avisos del servicio (seguridad, cambios, vencimientos).</li>
        <li>Con consentimiento separado y revocable: enviar novedades comerciales de GestionCarnica.</li>
        </ul>
        <h2>4. Bancos de datos</h2>
        <p>Los bancos de datos personales de GestionCarnica se inscribirán en el Registro Nacional de Protección de Datos Personales: [NOMBRE Y CÓDIGO DE INSCRIPCIÓN DEL BANCO DE DATOS].</p>
        <h2>5. Con quién compartimos datos</h2>
        <p>Solo con proveedores que necesitamos para prestar el servicio, bajo contrato y con obligación de confidencialidad:</p>
        <ul>
        <li>Alojamiento y copias de seguridad: [PROVEEDOR, PAÍS].</li>
        <li>Envío de correos: [PROVEEDOR, PAÍS].</li>
        <li>Cobro de la suscripción: Mercado Pago.</li>
        <li>Comprobantes electrónicos: el OSE que configure el Cliente (por ejemplo Nubefact) y SUNAT.</li>
        <li>Medición de visitas de la página pública: Google Analytics, solo si la persona lo acepta en el aviso de cookies.</li>
        </ul>
        <p>Si un proveedor está fuera del Perú, se trata de un flujo transfronterizo de datos que se realiza con las garantías que exige la ley. No vendemos datos personales.</p>
        <h2>6. Cuánto tiempo los guardamos</h2>
        <p>Mientras la cuenta esté vigente y hasta 90 días después de cancelada, salvo la información que debamos conservar por obligaciones tributarias o legales (por ejemplo, comprobantes por el plazo que fija la ley).</p>
        <h2>7. Seguridad</h2>
        <p>Contraseñas cifradas con un algoritmo resistente (Argon2id), segundo factor de autenticación, conexión cifrada (HTTPS), separación de datos por empresa en la base de datos, permisos por rol, registro de accesos y copias de seguridad diarias. Si ocurre un incidente que afecte datos personales, lo comunicaremos al Cliente y a la autoridad según la normativa.</p>
        <h2>8. Tus derechos</h2>
        <p>Puedes ejercer tus derechos de acceso, rectificación, cancelación y oposición (ARCO) escribiendo a [CORREO DE PRIVACIDAD] con tu nombre, copia de tu documento de identidad y el pedido. Respondemos en los plazos de ley. Si tus datos fueron registrados por una empresa que usa GestionCarnica (por ejemplo, como su cliente), dirige tu pedido a esa empresa; la ayudaremos a atenderlo. También puedes acudir a la Autoridad Nacional de Protección de Datos Personales del Ministerio de Justicia y Derechos Humanos.</p>
        <h2>9. Cookies</h2>
        <p>Usamos una cookie técnica indispensable para mantener la sesión iniciada. No usamos cookies de publicidad. En la página pública, la medición de visitas solo se activa si la aceptas en el aviso de cookies, y puedes cambiar tu elección desde «Preferencias de cookies» al pie de la página. La aplicación guarda en tu navegador preferencias (tema, vistas y menú) y, en algunas pantallas, las acciones que quedan pendientes de enviar cuando no hay señal.</p>
        <h2>10. Cambios</h2>
        <p>Publicaremos aquí cualquier cambio, con su número de versión y su fecha, y avisaremos por correo cuando sea relevante.</p>
        HTML;
};
