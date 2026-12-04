// Componentes compartidos de pantalla. Importar desde aquí:
//   import { Button, DataTable, Field, Input, Modal, toast } from "@/components/ui";
// Muestra de todos en /componentes (solo en desarrollo).
export { Button, IconButton, buttonClass, type ButtonVariant } from "./Button";
export { Field, Input, Textarea, Select, Checkbox, Switch } from "./Field";
export { Modal } from "./Modal";
export { MapPicker, type LatLng, type MapReference } from "./MapPicker";
export { MapView, type MapPoint, type MapRoute } from "./MapView";
export { DataTable, Pagination, type Column, type SelectionProps } from "./DataTable";
export { Cifra } from "./Cifra";
export { FiltroSelect, FiltroFecha } from "./Filtro";
export { VistaToggle, useVista, type Vista } from "./VistaToggle";
export { ArchivoImportar } from "./ArchivoImportar";
export { Franja } from "./Franja";
export { Badge, StatusBadge, Alert, PageHeader, Tabs, DetailList, type Tone } from "./display";
export { toast, confirmAction, UiHost } from "./feedback";
