{{/* Chart name */}}
{{- define "ratey.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/* Fully qualified app name */}}
{{- define "ratey.fullname" -}}
{{- if .Values.fullnameOverride }}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- $name := default .Chart.Name .Values.nameOverride }}
{{- if contains $name .Release.Name }}
{{- .Release.Name | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" }}
{{- end }}
{{- end }}
{{- end }}

{{- define "ratey.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}

{{- define "ratey.labels" -}}
helm.sh/chart: {{ include "ratey.chart" . }}
app.kubernetes.io/name: {{ include "ratey.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/* Selector labels for a component; usage: include "ratey.selectorLabels" (dict "root" . "component" "backend") */}}
{{- define "ratey.selectorLabels" -}}
app.kubernetes.io/name: {{ include "ratey.name" .root }}
app.kubernetes.io/instance: {{ .root.Release.Name }}
app.kubernetes.io/component: {{ .component }}
{{- end }}

{{- define "ratey.serviceAccountName" -}}
{{- if .Values.serviceAccount.create }}
{{- default (include "ratey.fullname" .) .Values.serviceAccount.name }}
{{- else }}
{{- default "default" .Values.serviceAccount.name }}
{{- end }}
{{- end }}

{{- define "ratey.secretName" -}}
{{- default (printf "%s-secrets" (include "ratey.fullname" .)) .Values.secrets.existingSecret }}
{{- end }}

{{- define "ratey.backend.fullname" -}}{{ include "ratey.fullname" . }}-backend{{- end }}
{{- define "ratey.frontend.fullname" -}}{{ include "ratey.fullname" . }}-frontend{{- end }}
{{- define "ratey.postgresql.fullname" -}}{{ include "ratey.fullname" . }}-postgresql{{- end }}
{{- define "ratey.storage.fullname" -}}{{ include "ratey.fullname" . }}-storage{{- end }}

{{- define "ratey.backend.image" -}}
{{- printf "%s:%s" .Values.backend.image.repository (default .Chart.AppVersion .Values.backend.image.tag) }}
{{- end }}
{{- define "ratey.frontend.image" -}}
{{- printf "%s:%s" .Values.frontend.image.repository (default .Chart.AppVersion .Values.frontend.image.tag) }}
{{- end }}

{{/* Scheme + host users reach the app on */}}
{{- define "ratey.publicOrigin" -}}
{{- if .Values.publicUrl }}
{{- .Values.publicUrl | trimSuffix "/" }}
{{- else }}
{{- printf "%s://%s" (ternary "https" "http" .Values.ingress.tls.enabled) .Values.ingress.host }}
{{- end }}
{{- end }}

{{/* Internal S3 endpoint the API talks to */}}
{{- define "ratey.storage.endpoint" -}}
{{- if .Values.storage.internal.enabled }}
{{- printf "http://%s:%d" (include "ratey.storage.fullname" .) (int .Values.storage.internal.port) }}
{{- else }}
{{- required "storage.external.endpoint is required when storage.internal.enabled=false" .Values.storage.external.endpoint }}
{{- end }}
{{- end }}

{{/* Browser-facing S3 endpoint for presigned uploads */}}
{{- define "ratey.storage.presignEndpoint" -}}
{{- if .Values.storage.presignEndpoint }}
{{- .Values.storage.presignEndpoint }}
{{- else if and .Values.storage.internal.enabled .Values.ingress.enabled }}
{{- include "ratey.publicOrigin" . }}
{{- else if .Values.storage.internal.enabled }}
{{- fail "storage.presignEndpoint is required for bundled storage without an ingress (e.g. http://<node-ip>:<storage nodePort>)" }}
{{- else }}
{{- include "ratey.storage.endpoint" . }}
{{- end }}
{{- end }}

{{/* Public base URL of stored objects */}}
{{- define "ratey.storage.publicUrl" -}}
{{- if .Values.storage.publicUrl }}
{{- .Values.storage.publicUrl }}
{{- else if and .Values.storage.internal.enabled .Values.ingress.enabled }}
{{- printf "%s/%s" (include "ratey.publicOrigin" .) .Values.storage.bucket }}
{{- else if .Values.storage.internal.enabled }}
{{- printf "%s/%s" (include "ratey.storage.presignEndpoint" . | trimSuffix "/") .Values.storage.bucket }}
{{- else }}
{{- fail "storage.publicUrl is required when using external storage" }}
{{- end }}
{{- end }}

{{/* Reuse an existing random value across upgrades so secrets don't rotate on every helm upgrade */}}
{{- define "ratey.keepOrRandom" -}}
{{- $root := .root }}{{- $key := .key }}{{- $explicit := .value }}
{{- if $explicit }}
{{- $explicit }}
{{- else }}
{{- $existing := lookup "v1" "Secret" $root.Release.Namespace (printf "%s-secrets" (include "ratey.fullname" $root)) }}
{{- if and $existing (index $existing.data $key) }}
{{- index $existing.data $key | b64dec }}
{{- else }}
{{- randAlphaNum 40 }}
{{- end }}
{{- end }}
{{- end }}
