import React, { useCallback, useMemo } from 'react'

import * as Yup from 'yup';
import { PDFDocument } from 'pdf-lib'
import download from 'downloadjs'

import { useFormik } from 'formik'

import Grid from '@mui/joy/Grid'
import Typography from '@mui/joy/Typography'
import FormControl from '@mui/joy/FormControl'
import FormLabel from '@mui/joy/FormLabel'
import FormHelperText from '@mui/joy/FormHelperText'
import Input from '@mui/joy/Input'
import Checkbox from '@mui/joy/Checkbox'
import Select from '@mui/joy/Select'
import Option from '@mui/joy/Option'
import Button from '@mui/joy/Button'

import formConfig from './formConfig'

import './App.css'

async function downloadPdf(url) {
  // Fetch the PDF with form fields
  const formPdfBytes = await fetch(url).then(res => res.arrayBuffer())

  // Load a PDF with form fields
  const pdfDoc = await PDFDocument.load(formPdfBytes)

  return pdfDoc;
}



/*
[
  
]
*/

function App() {
  const form = useFormik({
    initialValues: generateInitialValues(formConfig),
    validationSchema: generateValidationSchema(formConfig),
    onChange: (event) => { console.log('onChange', event) },
    onSubmit: handleSubmit
  })

  /*
  data.forEach((field) => {
    initialValues[field.name] = field.value || '';
    if (field.required) {
      validationSchema[field.name] = Yup.string().required(`${field.label} is required`);
    }
  });
  */

  function generateInitialValues(formConfig) {
    let localValues = null

    try {
      localValues = JSON.parse(localStorage.getItem('uge-form-values')) || null
    } catch (err) {
      console.error('Error parsing local storage values', err)
    }

    console.log('localValues parsed', localStorage.getItem('uge-form-values'), JSON.parse(localStorage.getItem('uge-form-values')))

    const initialValues = localValues || {}
    formConfig.forEach((section) => {
      section.fieldGroups.forEach((fieldGroup) => {
        fieldGroup.fields.forEach((field) => {
          const fieldName = `${section.name}_${field.name}`;
          if (!initialValues[fieldName]) {
            initialValues[fieldName] = field.defaultValue || ''
          }
        })
      })
    })
    return initialValues
  }

  function generateValidationSchema(formConfig) {
    const validationSchema = {}
    formConfig.forEach((section) => {
      section.fieldGroups.forEach((fieldGroup) => {
        fieldGroup.fields.forEach((field) => {
          const fieldName = `${section.name}_${field.name}`;
          // if (field.required) {
            // validationSchema[fieldName] = Yup.string().required('Required field / Обязательное поле');
          // }
        })
      })
    })
    return Yup.object().shape(validationSchema);
  }

  const FormSection = React.memo(({ section, form }) => (
    <div
      key={section.name}
      style={{
        marginBottom: '20px'
      }}
    >
      <Typography level="h2" sx={{ marginBottom: '10px' }}>
        {section.prefixTitle ? `${section.prefixTitle}: ` : ''}{section.titleEn}{section.titleRu ? ` / ${section.titleRu}` : ''}
      </Typography>
      {section.fieldGroups.map((fieldGroup, index) => (
        <FieldGroup
          key={fieldGroup.name}
          section={section}
          fieldGroup={fieldGroup}
          form={form}
        />
      ))}
    </div>
  ));
  
  const FieldGroup = React.memo(({ section, fieldGroup, form }) => (
    <div
      key={`${section.name}_${fieldGroup.name}`}
    >
      {fieldGroup.titleEn ? (
        <Typography level="h3" sx={{ marginBottom: '15px' }}>
          {fieldGroup.titleEn}{fieldGroup.titleRu ? ` / ${fieldGroup.titleRu}` : ''}
        </Typography>
      ) : null}
      <Grid
        container
        spacing={1}
        columns={16}
        sx={{
          flexGrow: 1,
          marginBottom: '15px',
        }}
      >
        {fieldGroup.fields.map((field, index) => {
          const fieldName = `${section.name}_${field.name}`;
          return (
            <Field key={fieldName} field={field} fieldName={fieldName} form={form} />
          );
        })}
      </Grid>
    </div>
  ));
  
  const Field = React.memo(({ field, fieldName, form }) => (
    <Grid
      key={fieldName}
      xs={field.column}
    >
      <FormControl error={form.errors[fieldName]}>
        {field.type !== 'checkbox' ? (
          <FormLabel>
            {field.labelEn}{field.labelRu ? ` / ${field.labelRu}` : ''}
          </FormLabel>
        ) : null}
        {(() => {
          if (field.type === 'select') {
            return (
              <Select
                id={fieldName}
                name={fieldName}
                defaultValue={form.values[fieldName] || null}
                placeholder={field.labelEs || field.labelEn}
                onChange={(event, newValue) => {
                  form.handleChange(event)
                  form.setFieldValue(fieldName, newValue)
                }}
              >
                {field.options.map((option, index) => (
                  <Option key={index} value={option.value}>
                    {option.labelEn} / {option.labelRu} / {option.labelEs}
                  </Option>
                ))}
              </Select>
            );
          } else if (field.type === 'checkbox') {
            return (
              <Checkbox
                id={fieldName}
                name={fieldName}
                defaultChecked={form.values[fieldName] || ''}
                label={field.labelEs || field.labelEn}
                onChange={(event, newValue) => {
                  form.handleChange(event)
                  form.setFieldValue(fieldName, event.target.checked)
                }}
              />
            );
          } else {
            return (
              <Input
                id={fieldName}
                name={fieldName}
                defaultValue={form.values[fieldName] || ''}
                placeholder={field.labelEs || field.labelEn}
                onChange={form.handleChange}
              />
            );
          }
        })()}
        {form.errors[fieldName] ? (
          <FormHelperText>{form.errors[fieldName]}</FormHelperText>
        ) : null}
      </FormControl>
    </Grid>
  ));
  
  const generateForm = useCallback((formConfig, form) => {
    return formConfig.map((section, index) => (
      <FormSection
        key={section.name}
        section={section}
        form={form}
      />
    ))
  }, [form.errors]);

  async function handleSaveToLocalStorage() {
    localStorage.setItem('uge-form-values', JSON.stringify(form.values));
    console.log('Saved to localStorage', localStorage.getItem('uge-form-values'))
  }

  async function handleSubmit() {
    console.log('handleSubmit', form.values);
    const combinedApellidos = (`${form.values.dex_apellido_1 || ''} ${form.values.dex_apellido_2 || ''}`).trim();
    const combinedRepApellidos = (`${form.values.dr_apellido_1 || ''} ${form.values.dr_apellido_2 || ''}`).trim();
    const combinedDfdApellidos = (`${form.values.dfd_apellido_1 || ''} ${form.values.dfd_apellido_2 || ''}`).trim();
    // 'Z0999999H' → ['Z', '0999999', 'H']
    const separatedNIE = form.values.dex_nie.match(/([a-zA-Z])(\d{7})([a-zA-Z])/)
    const separatedNIETitular = form.values.dfd_nie.match(/([a-zA-Z])(\d{7})([a-zA-Z])/)

    // Get all fields in the PDF by their names

    // Fill in fields
    if (form.values.settings_declaracion_penales) {
      const declaracionPenalesPdf = await downloadPdf(process.env.PUBLIC_URL + '/files/DECLARACION_DE_CARECER_ANTECEDENTES_DE_PENALES.pdf')
      const declaracionPenalesForm = declaracionPenalesPdf.getForm()

      const declaracionPenalesFields = {
        dex: {
          nombre_apellidos: declaracionPenalesForm.getTextField('DEX_NOM_APE'),
          nacionalidad: declaracionPenalesForm.getTextField('DEX_NACION'),
          nac_dia: declaracionPenalesForm.getTextField('DEX_DIA_NAC'),
          nac_mes: declaracionPenalesForm.getTextField('DEX_MES_NAC'),
          nac_anyo: declaracionPenalesForm.getTextField('DEX_ANYO_NAC'),
          passport_nie: declaracionPenalesForm.getTextField('DEX_PASANIE'),
          address_domicilio: declaracionPenalesForm.getTextField('DEX_DOMIC'),
          address_cp: declaracionPenalesForm.getTextField('DEX_CP'),
          address_localidad: declaracionPenalesForm.getTextField('DEX_LOCAL'),
          address_provincia: declaracionPenalesForm.getTextField('DEX_PROV'),
        },
        fir: {
          provincia: declaracionPenalesForm.getTextField('FIR_PROV'),
          dia: declaracionPenalesForm.getTextField('FIR_DIA'),
          mes: declaracionPenalesForm.getTextField('FIR_MES'),
          anyo: declaracionPenalesForm.getTextField('FIR_ANYO'),
        },
      }

      declaracionPenalesFields.dex.nombre_apellidos.setText(`${form.values.dex_nombre} ${combinedApellidos}`)
      declaracionPenalesFields.dex.nacionalidad.setText(form.values.dex_nacionalidad)
      declaracionPenalesFields.dex.passport_nie.setText(form.values.dex_nie || form.values.dex_passport)
      declaracionPenalesFields.dex.nac_dia.setText(form.values.dex_nac_dia)
      declaracionPenalesFields.dex.nac_mes.setText(form.values.dex_nac_mes)
      declaracionPenalesFields.dex.nac_anyo.setText(form.values.dex_nac_anyo)
      declaracionPenalesFields.dex.address_domicilio.setText(
        `${form.values.dex_address_domicilio} ${form.values.dex_address_num} ${form.values.dex_address_piso || ''}`
      )
      declaracionPenalesFields.dex.address_cp.setText(form.values.dex_address_cp)
      declaracionPenalesFields.dex.address_localidad.setText(form.values.dex_address_localidad)
      declaracionPenalesFields.dex.address_provincia.setText(form.values.dex_address_provincia)

      declaracionPenalesFields.fir.provincia.setText(form.values.fir_provincia)
      declaracionPenalesFields.fir.dia.setText(form.values.fir_dia)
      const firMonthFormatted = (parseInt(form.values.fir_mes)) ? (
        new Intl.DateTimeFormat('es-ES', { month: 'long' }).format(new Date(2024, form.values.fir_mes - 1))
      ) : form.values.fir_mes;
      declaracionPenalesFields.fir.mes.setText(firMonthFormatted)
      declaracionPenalesFields.fir.anyo.setText(form.values.fir_anyo)

      const pdfBytes = await declaracionPenalesPdf.save()

      download(pdfBytes, "DECLARACION_DE_CARECER_ANTECEDENTES_DE_PENALES.pdf", "application/pdf");
    }

    if (form.values.settings_designacion_de_representante) {
      const designacionDeRepresentantePdf = await downloadPdf(process.env.PUBLIC_URL + '/files/DESIGNACION_DE_REPRESENTANTE.pdf')
      const designacionDeRepresentanteForm = designacionDeRepresentantePdf.getForm()

      const designacionDeRepresentanteFields = {
        dex: {
          nombre: designacionDeRepresentanteForm.getTextField('DEX_NOMBRE'),
          apellido_1: designacionDeRepresentanteForm.getTextField('DEX_APE1'),
          apellido_2: designacionDeRepresentanteForm.getTextField('DEX_APE2'),
          nacionalidad: designacionDeRepresentanteForm.getTextField('DEX_NACION'),
          nie: designacionDeRepresentanteForm.getTextField('DEX_NIE1'),
          passport: designacionDeRepresentanteForm.getTextField('DEX_PASA'),
          nac_dia: designacionDeRepresentanteForm.getTextField('DEX_DIA_NAC'),
          nac_mes: designacionDeRepresentanteForm.getTextField('DEX_MES_NAC'),
          nac_anyo: designacionDeRepresentanteForm.getTextField('DEX_ANYO_NAC'),
          nac_lugar: designacionDeRepresentanteForm.getTextField('DEX_LN'),
          pais: designacionDeRepresentanteForm.getTextField('DEX_PAIS'),
          padre_nombre: designacionDeRepresentanteForm.getTextField('DEX_NP'),
          madre_nombre: designacionDeRepresentanteForm.getTextField('DEX_NM'),
          ec: designacionDeRepresentanteForm.getRadioGroup('DEX_EC'),
          address_domicilio: designacionDeRepresentanteForm.getTextField('DEX_DOMIC'),
          address_num: designacionDeRepresentanteForm.getTextField('DEX_NUM'),
          address_piso: designacionDeRepresentanteForm.getTextField('DEX_PISO'),
          address_cp: designacionDeRepresentanteForm.getTextField('DEX_CP'),
          address_localidad: designacionDeRepresentanteForm.getTextField('DEX_LOCAL'),
          address_provincia: designacionDeRepresentanteForm.getTextField('DEX_PROV'),
          phone: designacionDeRepresentanteForm.getTextField('DEX_TFNO'),
          email: designacionDeRepresentanteForm.getTextField('DEX_EMAIL'),
        },
        residenceType: designacionDeRepresentanteForm.getTextField('RESIDENCE_TYPE'),
        dr: {
          nie: designacionDeRepresentanteForm.getTextField('DR_NIE'),
          razonSocial: designacionDeRepresentanteForm.getTextField('DR_RS'),
          nombre: designacionDeRepresentanteForm.getTextField('DR_NOMBRE'),
          apellido_1: designacionDeRepresentanteForm.getTextField('DR_APE1'),
          apellido_2: designacionDeRepresentanteForm.getTextField('DR_APE2'),
          addressDoicilio: designacionDeRepresentanteForm.getTextField('DR_DOMIC'),
          addressNum: designacionDeRepresentanteForm.getTextField('DR_NUM'),
          addressPiso: designacionDeRepresentanteForm.getTextField('DR_PISO'),
          addressLocalidad: designacionDeRepresentanteForm.getTextField('DR_LOCAL'),
          addressCp: designacionDeRepresentanteForm.getTextField('DR_CP'),
          addressProvincia: designacionDeRepresentanteForm.getTextField('DR_PROV'),
          phone: designacionDeRepresentanteForm.getTextField('DR_TFNO'),
          email: designacionDeRepresentanteForm.getTextField('DR_EMAIL'),
        },
        fir: {
          provincia: designacionDeRepresentanteForm.getTextField('FIR_PROV'),
          dia: designacionDeRepresentanteForm.getTextField('FIR_DIA'),
          mes: designacionDeRepresentanteForm.getTextField('FIR_MES'),
          anyo: designacionDeRepresentanteForm.getTextField('FIR_ANYO'),
        },
      }

      designacionDeRepresentanteFields.dex.nombre.setText(form.values.dex_nombre)
      designacionDeRepresentanteFields.dex.apellido_1.setText(form.values.dex_apellido_1)
      designacionDeRepresentanteFields.dex.apellido_2.setText(form.values.dex_apellido_2)
      designacionDeRepresentanteFields.dex.nacionalidad.setText(form.values.dex_nacionalidad)
      designacionDeRepresentanteFields.dex.nie.setText(form.values.dex_nie)
      designacionDeRepresentanteFields.dex.passport.setText(form.values.dex_passport)
      designacionDeRepresentanteFields.dex.nac_dia.setText(form.values.dex_nac_dia)
      designacionDeRepresentanteFields.dex.nac_mes.setText(form.values.dex_nac_mes)
      designacionDeRepresentanteFields.dex.nac_anyo.setText(form.values.dex_nac_anyo)
      designacionDeRepresentanteFields.dex.nac_lugar.setText(form.values.dex_nac_lugar)
      designacionDeRepresentanteFields.dex.pais.setText(form.values.dex_pais)
      designacionDeRepresentanteFields.dex.padre_nombre.setText(form.values.dex_padre_nombre)
      designacionDeRepresentanteFields.dex.madre_nombre.setText(form.values.dex_madre_nombre)
      designacionDeRepresentanteFields.dex.ec.select(form.values.dex_ec)
      designacionDeRepresentanteFields.dex.address_domicilio.setText(form.values.dex_address_domicilio)
      designacionDeRepresentanteFields.dex.address_num.setText(form.values.dex_address_num)
      designacionDeRepresentanteFields.dex.address_piso.setText(form.values.dex_address_piso)
      designacionDeRepresentanteFields.dex.address_cp.setText(form.values.dex_address_cp)
      designacionDeRepresentanteFields.dex.address_localidad.setText(form.values.dex_address_localidad)
      designacionDeRepresentanteFields.dex.address_provincia.setText(form.values.dex_address_provincia)
      designacionDeRepresentanteFields.dex.phone.setText(form.values.dex_phone)
      designacionDeRepresentanteFields.dex.email.setText(form.values.dex_email)

      designacionDeRepresentanteFields.residenceType.setText('autorización de residencia')

      designacionDeRepresentanteFields.dr.nie.setText(form.values.dr_nie)
      // designacionDeRepresentanteFields.dr.razonSocial.setText(form.values.dr_razon_social)
      designacionDeRepresentanteFields.dr.nombre.setText(form.values.dr_nombre)
      designacionDeRepresentanteFields.dr.apellido_1.setText(form.values.dr_apellido_1)
      designacionDeRepresentanteFields.dr.apellido_2.setText(form.values.dr_apellido_2)
      designacionDeRepresentanteFields.dr.addressDoicilio.setText(form.values.dr_address_domicilio)
      designacionDeRepresentanteFields.dr.addressNum.setText(form.values.dr_address_num)
      designacionDeRepresentanteFields.dr.addressPiso.setText(form.values.dr_address_piso)
      designacionDeRepresentanteFields.dr.addressLocalidad.setText(form.values.dr_address_localidad)
      designacionDeRepresentanteFields.dr.addressCp.setText(form.values.dr_address_cp)
      designacionDeRepresentanteFields.dr.addressProvincia.setText(form.values.dr_address_provincia)
      designacionDeRepresentanteFields.dr.phone.setText(form.values.dr_phone)
      designacionDeRepresentanteFields.dr.email.setText(form.values.dr_email)

      designacionDeRepresentanteFields.fir.provincia.setText(form.values.fir_provincia)
      designacionDeRepresentanteFields.fir.dia.setText(form.values.fir_dia)
      const firMonthFormatted = (parseInt(form.values.fir_mes)) ? (
        new Intl.DateTimeFormat('es-ES', { month: 'long' }).format(new Date(2024, form.values.fir_mes - 1))
      ) : form.values.fir_mes;
      designacionDeRepresentanteFields.fir.mes.setText(firMonthFormatted)
      designacionDeRepresentanteFields.fir.anyo.setText(form.values.fir_anyo)

      const pdfBytes = await designacionDeRepresentantePdf.save()

      download(pdfBytes, "DESIGNACION_DE_REPRESENTANTE.pdf", "application/pdf");
    }

    if (form.values.settings_reta_letter) {
      const retaLetterPdf = await downloadPdf(process.env.PUBLIC_URL + '/files/RETA_LETTER.pdf')
      const retaLetterForm = retaLetterPdf.getForm()

      const retaLetterFields = {
        dex: {
          nombre_apellidos: retaLetterForm.getTextField('DEX_NOM_APE'),
        },
        fir: {
          provincia: retaLetterForm.getTextField('FIR_PROV'),
          dia: retaLetterForm.getTextField('FIR_DIA'),
          mes: retaLetterForm.getTextField('FIR_MES'),
          anyo: retaLetterForm.getTextField('FIR_ANYO'),
        },
      }

      retaLetterFields.dex.nombre_apellidos.setText(`${form.values.dex_nombre} ${combinedApellidos}`)

      retaLetterFields.fir.provincia.setText(form.values.fir_provincia)
      retaLetterFields.fir.dia.setText(form.values.fir_dia)
      const firMonthFormatted = (parseInt(form.values.fir_mes)) ? (
        new Intl.DateTimeFormat('es-ES', { month: 'long' }).format(new Date(2024, form.values.fir_mes - 1))
      ) : form.values.fir_mes;
      retaLetterFields.fir.mes.setText(firMonthFormatted)
      retaLetterFields.fir.anyo.setText(form.values.fir_anyo)

      const pdfBytes = await retaLetterPdf.save()

      download(pdfBytes, "RETA_LETTER.pdf", "application/pdf");
    }

    if (form.values.settings_mi_t) {
      const mitPdf = await downloadPdf(process.env.PUBLIC_URL + '/files/MI_T.pdf')
      const mitForm = mitPdf.getForm()

      const mitFields = {
        // solicitud de autorización de residencia
        sa: mitForm.getRadioGroup('SA'),
        saSub: mitForm.getRadioGroup('SA_SUB'),
        // tipo de autorización
        ta: mitForm.getRadioGroup('SA'),
        taSub: mitForm.getRadioGroup('SA_SUB'),
        // datos del extranjero/a
        dex: {
          passport: mitForm.getTextField('DEX_PASA'),
          nie_1: mitForm.getTextField('DEX_NIE1'),
          nie_2: mitForm.getTextField('DEX_NIE_2'),
          nie_3: mitForm.getTextField('DEX_NIE_3'),
          apellidos: mitForm.getTextField('DEX_APE1'),
          nombre: mitForm.getTextField('DEX_NOMBRE'),
          nac_lugar: mitForm.getTextField('DEX_LN'),
          sexo: mitForm.getRadioGroup('DEX_SEXO'),
          ec: mitForm.getRadioGroup('DEX_EC'),
          nac_dia: mitForm.getTextField('DEX_DIA_NAC'),
          nac_mes: mitForm.getTextField('DEX_MES_NAC'),
          nac_anyo: mitForm.getTextField('DEX_ANYO_NAC'),
          pais: mitForm.getTextField('DEX_PAIS'),
          nacionalidad: mitForm.getTextField('DEX_NACION'),
          padre_nombre: mitForm.getTextField('DEX_NP'),
          madre_nombre: mitForm.getTextField('DEX_NM'),
          address_domicilio: mitForm.getTextField('DEX_DOMIC'),
          address_num: mitForm.getTextField('DEX_NUM'),
          address_piso: mitForm.getTextField('DEX_PISO'),
          address_localidad: mitForm.getTextField('DEX_LOCAL'),
          address_cp: mitForm.getTextField('DEX_CP'),
          address_provincia: mitForm.getTextField('DEX_PROV'),
          address_country: mitForm.getTextField('DEX_PAISRES'),
          phone: mitForm.getTextField('DEX_TFNO'),
          email: mitForm.getTextField('DEX_EMAIL'),
        },
        // datos de la empresa/entidad en espana
        dee: {
          nombreRazonSocial: mitForm.getTextField('DEE_NOM'),
          dni: mitForm.getTextField('DEE_DNI'),
          actividad: mitForm.getTextField('DEE_ACT'),
          ocupacion: mitForm.getTextField('DEE_OCUP'),
          address_domicilio: mitForm.getTextField('DEE_DOMIC'),
          address_num: mitForm.getTextField('DEE_NUM'),
          address_piso: mitForm.getTextField('DEE_PISO'),
          address_localidad: mitForm.getTextField('DEE_LOCAL'),
          address_cp: mitForm.getTextField('DEE_CP'),
          address_provincia: mitForm.getTextField('DEE_PROV'),
          phone: mitForm.getTextField('DEE_TFNO'),
          email: mitForm.getTextField('DEE_EMAIL'),
          nombre_razon_social_desplasa: mitForm.getTextField('DEE_NRZE'),
        },
        dr: {
          apellidos: mitForm.getTextField('DR_APELLIDOS'),
          nombre: mitForm.getTextField('DR_NOMBRE'),
          nie: mitForm.getTextField('DR_DNI'),
          phone: mitForm.getTextField('DR_TFNO'),
          email: mitForm.getTextField('DR_EMAIL'),
        },
        nrc: mitForm.getTextField('NRC_TITULAR'),
        fir: {
          provincia: mitForm.getTextField('FIR_PROV'),
          dia: mitForm.getTextField('FIR_DIA'),
          mes: mitForm.getTextField('FIR_MES'),
          anyo: mitForm.getTextField('FIR_ANYO'),
        },
      }

      // mitFields.sa.select(form.values.sa)
      // mitFields.saSub.select(form.values.saSub)
      // mitFields.ta.select(form.values.ta)
      // mitFields.taSub.select(form.values.taSub)

      mitFields.dex.passport.setText(form.values.dex_passport)
      mitFields.dex.nie_1.setText(separatedNIE && separatedNIE[0] || '')
      mitFields.dex.nie_2.setText(separatedNIE && separatedNIE[1] || '')
      mitFields.dex.nie_3.setText(separatedNIE && separatedNIE[2] || '')
      mitFields.dex.apellidos.setText(combinedApellidos)
      mitFields.dex.nombre.setText(form.values.dex_nombre)
      mitFields.dex.nac_lugar.setText(form.values.dex_nac_lugar)
      mitFields.dex.sexo.select(form.values.dex_sexo)
      mitFields.dex.ec.select(form.values.dex_ec)
      mitFields.dex.nac_dia.setText(form.values.dex_nac_dia)
      mitFields.dex.nac_mes.setText(form.values.dex_nac_mes)
      mitFields.dex.nac_anyo.setText(form.values.dex_nac_anyo)
      mitFields.dex.pais.setText(form.values.dex_pais)
      mitFields.dex.nacionalidad.setText(form.values.dex_nacionalidad)
      mitFields.dex.padre_nombre.setText(form.values.dex_padre_nombre)
      mitFields.dex.madre_nombre.setText(form.values.dex_madre_nombre)
      mitFields.dex.address_domicilio.setText(form.values.dex_address_domicilio)
      mitFields.dex.address_num.setText(form.values.dex_address_num)
      mitFields.dex.address_piso.setText(form.values.dex_address_piso)
      mitFields.dex.address_localidad.setText(form.values.dex_address_localidad)
      mitFields.dex.address_cp.setText(form.values.dex_address_cp)
      mitFields.dex.address_provincia.setText(form.values.dex_address_provincia)
      mitFields.dex.address_country.setText(form.values.dex_address_country)
      mitFields.dex.phone.setText(form.values.dex_phone)
      mitFields.dex.email.setText(form.values.dex_email)

      /*
      mitFields.dee.nombreRazonSocial.setText(form.values.dee_nombre_razon_social)
      mitFields.dee.dni.setText(form.values.dee_dni)
      mitFields.dee.actividad.setText(form.values.dee_actividad)
      mitFields.dee.ocupacion.setText(form.values.dee_ocupacion)
      mitFields.dee.address_domicilio.setText(form.values.dee_address_domicilio)
      mitFields.dee.address_num.setText(form.values.dee_address_num)
      mitFields.dee.address_piso.setText(form.values.dee_address_piso)
      mitFields.dee.address_localidad.setText(form.values.dee_address_localidad)
      mitFields.dee.address_cp.setText(form.values.dee_address_cp)
      mitFields.dee.address_provincia.setText(form.values.dee_address_provincia)
      mitFields.dee.phone.setText(form.values.dee_phone)
      mitFields.dee.email.setText(form.values.dee_email)
      */

      mitFields.dr.apellidos.setText(combinedRepApellidos)
      mitFields.dr.nombre.setText(form.values.dr_nombre)
      mitFields.dr.nie.setText(form.values.dr_nie)
      mitFields.dr.phone.setText(form.values.dr_phone)
      mitFields.dr.email.setText(form.values.dr_email)

      mitFields.nrc.setText(form.values.misc_nrc)

      mitFields.fir.provincia.setText(form.values.fir_provincia)
      mitFields.fir.dia.setText(form.values.fir_dia)
      const firMonthFormatted = (parseInt(form.values.fir_mes)) ? (
        new Intl.DateTimeFormat('es-ES', { month: 'long' }).format(new Date(2024, form.values.fir_mes - 1))
      ) : form.values.fir_mes;
      mitFields.fir.mes.setText(firMonthFormatted)
      mitFields.fir.anyo.setText(form.values.fir_anyo)

      const pdfBytes = await mitPdf.save()

      download(pdfBytes, "MI_T.pdf", "application/pdf");
    }

    if (form.values.settings_mi_f) {
      const mifPdf = await downloadPdf(process.env.PUBLIC_URL + '/files/MI_F.pdf')
      const mifForm = mifPdf.getForm()

      const mifFields = {
        // solicitud de autorización de residencia
        // sa: mifForm.getCheckbox('SA_FPAC'),
        // tipo de autorización
        ta: mifForm.getRadioGroup('TA'),
        taSub: mifForm.getRadioGroup('TA_SUB'),
        // datos del extranjero/a
        dex: {
          passport: mifForm.getTextField('DEX_PASA'),
          nie_1: mifForm.getTextField('DEX_NIE1'),
          nie_2: mifForm.getTextField('DEX_NIE_2'),
          nie_3: mifForm.getTextField('DEX_NIE_3'),
          apellidos: mifForm.getTextField('DEX_APE1'),
          nombre: mifForm.getTextField('DEX_NOMBRE'),
          nac_lugar: mifForm.getTextField('DEX_LN'),
          sexo: mifForm.getRadioGroup('DEX_SEXO'),
          ec: mifForm.getRadioGroup('DEX_EC'),
          nac_dia: mifForm.getTextField('DEX_DIA_NAC'),
          nac_mes: mifForm.getTextField('DEX_MES_NAC'),
          nac_anyo: mifForm.getTextField('DEX_ANYO_NAC'),
          pais: mifForm.getTextField('DEX_PAIS'),
          nacionalidad: mifForm.getTextField('DEX_NACION'),
          padre_nombre: mifForm.getTextField('DEX_NP'),
          madre_nombre: mifForm.getTextField('DEX_NM'),
          address_domicilio: mifForm.getTextField('DEX_DOMIC'),
          address_num: mifForm.getTextField('DEX_NUM'),
          address_piso: mifForm.getTextField('DEX_PISO'),
          address_localidad: mifForm.getTextField('DEX_LOCAL'),
          address_cp: mifForm.getTextField('DEX_CP'),
          address_provincia: mifForm.getTextField('DEX_PROV'),
          address_country: mifForm.getTextField('DEX_PAISRES'),
          phone: mifForm.getTextField('DEX_TFNO'),
          email: mifForm.getTextField('DEX_EMAIL'),
        },
        dfd: {
          numreg: mifForm.getTextField('DFD_NUMREG'),
          passport: mifForm.getTextField('DFD_PASA'),
          nie_1: mifForm.getTextField('DFD_NIE_1'),
          nie_2: mifForm.getTextField('DFD_NIE_2'),
          nie_3: mifForm.getTextField('DFD_NIE_3'),
          apellidos: mifForm.getTextField('DFD_APE1'),
          nombre: mifForm.getTextField('DFD_NOMBRE'),
        },
        dr: {
          apellidos: mifForm.getTextField('DR_APELLIDOS'),
          nombre: mifForm.getTextField('DR_NOMBRE'),
          nie: mifForm.getTextField('DR_DNI'),
          phone: mifForm.getTextField('DR_TFNO'),
          email: mifForm.getTextField('DR_EMAIL'),
        },
        nrc: mifForm.getTextField('NRC_FAMILIAR'),
        fir: {
          provincia: mifForm.getTextField('FIR_PROV'),
          dia: mifForm.getTextField('FIR_DIA'),
          mes: mifForm.getTextField('FIR_MES'),
          anyo: mifForm.getTextField('FIR_ANYO'),
        },
      }

      // mifFields.sa.select(form.values.sa)
      // mifFields.saSub.select(form.values.saSub)
      // mifFields.ta.select(form.values.ta)
      // mifFields.taSub.select(form.values.taSub)

      mifFields.dex.passport.setText(form.values.dex_passport)
      mifFields.dex.nie_1.setText(separatedNIE && separatedNIE[1] || '')
      mifFields.dex.nie_2.setText(separatedNIE && separatedNIE[2] || '')
      mifFields.dex.nie_3.setText(separatedNIE && separatedNIE[3] || '')
      mifFields.dex.apellidos.setText(combinedApellidos)
      mifFields.dex.nombre.setText(form.values.dex_nombre)
      mifFields.dex.nac_lugar.setText(form.values.dex_nac_lugar)
      mifFields.dex.sexo.select(form.values.dex_sexo)
      mifFields.dex.ec.select(form.values.dex_ec)
      mifFields.dex.nac_dia.setText(form.values.dex_nac_dia)
      mifFields.dex.nac_mes.setText(form.values.dex_nac_mes)
      mifFields.dex.nac_anyo.setText(form.values.dex_nac_anyo)
      mifFields.dex.pais.setText(form.values.dex_pais)
      mifFields.dex.nacionalidad.setText(form.values.dex_nacionalidad)
      mifFields.dex.padre_nombre.setText(form.values.dex_padre_nombre)
      mifFields.dex.madre_nombre.setText(form.values.dex_madre_nombre)
      mifFields.dex.address_domicilio.setText(form.values.dex_address_domicilio)
      mifFields.dex.address_num.setText(form.values.dex_address_num)
      mifFields.dex.address_piso.setText(form.values.dex_address_piso)
      mifFields.dex.address_localidad.setText(form.values.dex_address_localidad)
      mifFields.dex.address_cp.setText(form.values.dex_address_cp)
      mifFields.dex.address_provincia.setText(form.values.dex_address_provincia)
      mifFields.dex.address_country.setText(form.values.dex_address_country)
      mifFields.dex.phone.setText(form.values.dex_phone)
      mifFields.dex.email.setText(form.values.dex_email)

      /*
      mifFields.dee.nombreRazonSocial.setText(form.values.dee_nombre_razon_social)
      mifFields.dee.dni.setText(form.values.dee_dni)
      mifFields.dee.actividad.setText(form.values.dee_actividad)
      mifFields.dee.ocupacion.setText(form.values.dee_ocupacion)
      mifFields.dee.address_domicilio.setText(form.values.dee_address_domicilio)
      mifFields.dee.address_num.setText(form.values.dee_address_num)
      mifFields.dee.address_piso.setText(form.values.dee_address_piso)
      mifFields.dee.address_localidad.setText(form.values.dee_address_localidad)
      mifFields.dee.address_cp.setText(form.values.dee_address_cp)
      mifFields.dee.address_provincia.setText(form.values.dee_address_provincia)
      mifFields.dee.phone.setText(form.values.dee_phone)
      mifFields.dee.email.setText(form.values.dee_email)
      */

      mifFields.dfd.numreg.setText(form.values.dfd_numreg)
      mifFields.dfd.passport.setText(form.values.dfd_passport)
      mifFields.dfd.nie_1.setText(separatedNIETitular && separatedNIETitular[1] || '')
      mifFields.dfd.nie_2.setText(separatedNIETitular && separatedNIETitular[2] || '')
      mifFields.dfd.nie_3.setText(separatedNIETitular && separatedNIETitular[3] || '')
      mifFields.dfd.apellidos.setText(combinedDfdApellidos)
      mifFields.dfd.nombre.setText(form.values.dfd_nombre)

      mifFields.dr.apellidos.setText(combinedRepApellidos)
      mifFields.dr.nombre.setText(form.values.dr_nombre)
      mifFields.dr.nie.setText(form.values.dr_nie)
      mifFields.dr.phone.setText(form.values.dr_phone)
      mifFields.dr.email.setText(form.values.dr_email)

      mifFields.nrc.setText(form.values.misc_nrc)

      mifFields.fir.provincia.setText(form.values.fir_provincia)
      mifFields.fir.dia.setText(form.values.fir_dia)
      const firMonthFormatted = (parseInt(form.values.fir_mes)) ? (
        new Intl.DateTimeFormat('es-ES', { month: 'long' }).format(new Date(2024, form.values.fir_mes - 1))
      ) : form.values.fir_mes;
      mifFields.fir.mes.setText(firMonthFormatted)
      mifFields.fir.anyo.setText(form.values.fir_anyo)

      const pdfBytes = await mifPdf.save()

      download(pdfBytes, "MI_F.pdf", "application/pdf");
    }

    if (form.values.settings_declaracion_de_entrada) {
      const declaracionDeEntradaPdf = await downloadPdf(process.env.PUBLIC_URL + '/files/DECLARACION_DE_ENTRADA.pdf')
      const declaracionDeEntradaForm = declaracionDeEntradaPdf.getForm()

      const declaracionDeEntradaFields = {
        // datos del extranjero/a
        dex: {
          nombre: declaracionDeEntradaForm.getTextField('DEX_NOMBRE'),
          apellido_1: declaracionDeEntradaForm.getTextField('DEX_APE1'),
          apellido_2: declaracionDeEntradaForm.getTextField('DEX_APE2'),
          nacionalidad: declaracionDeEntradaForm.getTextField('DEX_NACION'),
          nie: declaracionDeEntradaForm.getTextField('DEX_NIE1'),
          passport: declaracionDeEntradaForm.getTextField('DEX_PASA'),
          nac_dia: declaracionDeEntradaForm.getTextField('DEX_DIA_NAC'),
          nac_mes: declaracionDeEntradaForm.getTextField('DEX_MES_NAC'),
          nac_anyo: declaracionDeEntradaForm.getTextField('DEX_ANYO_NAC'),
          nac_lugar: declaracionDeEntradaForm.getTextField('DEX_LN'),
          pais: declaracionDeEntradaForm.getTextField('DEX_PAIS'),
          padre_nombre: declaracionDeEntradaForm.getTextField('DEX_NP'),
          madre_nombre: declaracionDeEntradaForm.getTextField('DEX_NM'),
          ec: declaracionDeEntradaForm.getRadioGroup('DEX_EC'),
          address_domicilio: declaracionDeEntradaForm.getTextField('DEX_DOMIC'),
          address_num: declaracionDeEntradaForm.getTextField('DEX_NUM'),
          address_piso: declaracionDeEntradaForm.getTextField('DEX_PISO'),
          address_cp: declaracionDeEntradaForm.getTextField('DEX_CP'),
          address_localidad: declaracionDeEntradaForm.getTextField('DEX_LOCAL'),
          address_provincia: declaracionDeEntradaForm.getTextField('DEX_PROV'),
          phone: declaracionDeEntradaForm.getTextField('DEX_TFNO'),
          email: declaracionDeEntradaForm.getTextField('DEX_EMAIL'),
        },
        de: {
          dia: declaracionDeEntradaForm.getTextField('DE_DIA'),
          mes: declaracionDeEntradaForm.getTextField('DE_MES'),
          anyo: declaracionDeEntradaForm.getTextField('DE_ANYO'),
          pais: declaracionDeEntradaForm.getTextField('DE_PAIS'),
          motivo: declaracionDeEntradaForm.getTextField('DE_MOTIVO1'),
          motivo2: declaracionDeEntradaForm.getTextField('DE_MOTIVO2'),
          time: declaracionDeEntradaForm.getTextField('DE_TIME'),
        },
        fir: {
          provincia: declaracionDeEntradaForm.getTextField('FIR_PROV'),
          dia: declaracionDeEntradaForm.getTextField('FIR_DIA'),
          mes: declaracionDeEntradaForm.getTextField('FIR_MES'),
          anyo: declaracionDeEntradaForm.getTextField('FIR_ANYO'),
        },
      }

      declaracionDeEntradaFields.dex.nombre.setText(form.values.dex_nombre)
      declaracionDeEntradaFields.dex.apellido_1.setText(form.values.dex_apellido_1)
      declaracionDeEntradaFields.dex.apellido_2.setText(form.values.dex_apellido_2)
      declaracionDeEntradaFields.dex.nacionalidad.setText(form.values.dex_nacionalidad)
      declaracionDeEntradaFields.dex.nie.setText(form.values.dex_nie)
      declaracionDeEntradaFields.dex.passport.setText(form.values.dex_passport)
      declaracionDeEntradaFields.dex.nac_dia.setText(form.values.dex_nac_dia)
      declaracionDeEntradaFields.dex.nac_mes.setText(form.values.dex_nac_mes)
      declaracionDeEntradaFields.dex.nac_anyo.setText(form.values.dex_nac_anyo)
      declaracionDeEntradaFields.dex.nac_lugar.setText(form.values.dex_nac_lugar)
      declaracionDeEntradaFields.dex.pais.setText(form.values.dex_pais)
      declaracionDeEntradaFields.dex.padre_nombre.setText(form.values.dex_padre_nombre)
      declaracionDeEntradaFields.dex.madre_nombre.setText(form.values.dex_madre_nombre)
      declaracionDeEntradaFields.dex.ec.select(form.values.dex_ec)
      declaracionDeEntradaFields.dex.address_domicilio.setText(form.values.dex_address_domicilio)
      declaracionDeEntradaFields.dex.address_num.setText(form.values.dex_address_num)
      declaracionDeEntradaFields.dex.address_piso.setText(form.values.dex_address_piso)
      declaracionDeEntradaFields.dex.address_cp.setText(form.values.dex_address_cp)
      declaracionDeEntradaFields.dex.address_localidad.setText(form.values.dex_address_localidad)
      declaracionDeEntradaFields.dex.address_provincia.setText(form.values.dex_address_provincia)
      declaracionDeEntradaFields.dex.phone.setText(form.values.dex_phone)
      declaracionDeEntradaFields.dex.email.setText(form.values.dex_email)

      // declaracionDeEntradaFields.de.dia.setText(form.values.de_dia)
      // declaracionDeEntradaFields.de.mes.setText(form.values.de_mes)
      // declaracionDeEntradaFields.de.anyo.setText(form.values.de_anyo)
      // declaracionDeEntradaFields.de.pais.setText(form.values.de_pais)
      declaracionDeEntradaFields.de.motivo.setText('Solicitar permiso de residencia')
      // declaracionDeEntradaFields.de.motivo2.setText(form.values.de_motivo2)
      // declaracionDeEntradaFields.de.time.setText(form.values.de_time)

      declaracionDeEntradaFields.fir.provincia.setText(form.values.fir_provincia)
      declaracionDeEntradaFields.fir.dia.setText(form.values.fir_dia)
      const firMonthFormatted = (parseInt(form.values.fir_mes)) ? (
        new Intl.DateTimeFormat('es-ES', { month: 'long' }).format(new Date(2024, form.values.fir_mes - 1))
      ) : form.values.fir_mes;
      declaracionDeEntradaFields.fir.mes.setText(firMonthFormatted)
      declaracionDeEntradaFields.fir.anyo.setText(form.values.fir_anyo)

      const pdfBytes = await declaracionDeEntradaPdf.save()

      download(pdfBytes, "DECLARACION_DE_ENTRADA.pdf", "application/pdf");
    }

    if (form.values.settings_ex_17) {
      const ex17Pdf = await downloadPdf(process.env.PUBLIC_URL + '/files/EX-17.pdf')
      const ex17Form = ex17Pdf.getForm()

      const ex17Fields = {
        // datos del extranjero/a
        dex: {
          passport: ex17Form.getTextField('DEX_PASA'),
          nie_1: ex17Form.getTextField('DEX_NIE1'),
          nie_2: ex17Form.getTextField('DEX_NIE_2'),
          nie_3: ex17Form.getTextField('DEX_NIE_3'),
          apellidos: ex17Form.getTextField('DEX_APE1'),
          nombre: ex17Form.getTextField('DEX_NOMBRE'),
          nac_lugar: ex17Form.getTextField('DEX_LN'),
          sexo: ex17Form.getRadioGroup('DEX_SEXO'),
          ec: ex17Form.getRadioGroup('DEX_EC'),
          nac_dia: ex17Form.getTextField('DEX_DIA_NAC'),
          nac_mes: ex17Form.getTextField('DEX_MES_NAC'),
          nac_anyo: ex17Form.getTextField('DEX_ANYO_NAC'),
          pais: ex17Form.getTextField('DEX_PAIS'),
          nacionalidad: ex17Form.getTextField('DEX_NACION'),
          padre_nombre: ex17Form.getTextField('DEX_NP'),
          madre_nombre: ex17Form.getTextField('DEX_NM'),
          address_domicilio: ex17Form.getTextField('DEX_DOMIC'),
          address_num: ex17Form.getTextField('DEX_NUM'),
          address_piso: ex17Form.getTextField('DEX_PISO'),
          address_localidad: ex17Form.getTextField('DEX_LOCAL'),
          address_cp: ex17Form.getTextField('DEX_CP'),
          address_provincia: ex17Form.getTextField('DEX_PROV'),
          phone: ex17Form.getTextField('DEX_TFNO'),
          email: ex17Form.getTextField('DEX_EMAIL'),
          nombre_apellidos: ex17Form.getTextField('DEX_NOM_APE'),
        },
        fir: {
          provincia: ex17Form.getTextField('FIR_PROV'),
          dia: ex17Form.getTextField('FIR_DIA'),
          mes: ex17Form.getTextField('FIR_MES'),
          anyo: ex17Form.getTextField('FIR_ANYO'),
        },
      }

      // mitFields.sa.select(form.values.sa)
      // mitFields.saSub.select(form.values.saSub)
      // mitFields.ta.select(form.values.ta)
      // mitFields.taSub.select(form.values.taSub)

      ex17Fields.dex.passport.setText(form.values.dex_passport)
      ex17Fields.dex.nie_1.setText(separatedNIE && separatedNIE[0] || '')
      ex17Fields.dex.nie_2.setText(separatedNIE && separatedNIE[1] || '')
      ex17Fields.dex.nie_3.setText(separatedNIE && separatedNIE[2] || '')
      ex17Fields.dex.apellidos.setText(combinedApellidos)
      ex17Fields.dex.nombre.setText(form.values.dex_nombre)
      ex17Fields.dex.nac_lugar.setText(form.values.dex_nac_lugar)
      ex17Fields.dex.sexo.select(form.values.dex_sexo)
      ex17Fields.dex.ec.select(form.values.dex_ec)
      ex17Fields.dex.nac_dia.setText(form.values.dex_nac_dia)
      ex17Fields.dex.nac_mes.setText(form.values.dex_nac_mes)
      ex17Fields.dex.nac_anyo.setText(form.values.dex_nac_anyo)
      ex17Fields.dex.pais.setText(form.values.dex_pais)
      ex17Fields.dex.nacionalidad.setText(form.values.dex_nacionalidad)
      ex17Fields.dex.padre_nombre.setText(form.values.dex_padre_nombre)
      ex17Fields.dex.madre_nombre.setText(form.values.dex_madre_nombre)
      ex17Fields.dex.address_domicilio.setText(form.values.dex_address_domicilio)
      ex17Fields.dex.address_num.setText(form.values.dex_address_num)
      ex17Fields.dex.address_piso.setText(form.values.dex_address_piso)
      ex17Fields.dex.address_localidad.setText(form.values.dex_address_localidad)
      ex17Fields.dex.address_cp.setText(form.values.dex_address_cp)
      ex17Fields.dex.address_provincia.setText(form.values.dex_address_provincia)
      ex17Fields.dex.phone.setText(form.values.dex_phone)
      ex17Fields.dex.email.setText(form.values.dex_email)

      ex17Fields.dex.nombre_apellidos.setText(`${form.values.dex_nombre} ${combinedApellidos}`)

      ex17Fields.fir.provincia.setText(form.values.fir_provincia)
      ex17Fields.fir.dia.setText(form.values.fir_dia)
      const firMonthFormatted = (parseInt(form.values.fir_mes)) ? (
        new Intl.DateTimeFormat('es-ES', { month: 'long' }).format(new Date(2024, form.values.fir_mes - 1))
      ) : form.values.fir_mes;
      ex17Fields.fir.mes.setText(firMonthFormatted)
      ex17Fields.fir.anyo.setText(form.values.fir_anyo)

      const pdfBytes = await ex17Pdf.save()

      download(pdfBytes, "EX_17.pdf", "application/pdf");
    }
  }

  return (
    <div
      className="App"
    >
      <Typography level="h1">
        UGE Form Generator
      </Typography>
      <Typography level="h3" sx={{ marginBottom: '20px' }}>
        by <a href="https://t.me/notarseniy">@notarseniy</a>
      </Typography>

      <form onSubmit={form.handleSubmit}>
        {useMemo(() => generateForm(formConfig, form), [form.errors])}

        <Button
          onClick={() => {
            console.log('values', form.values, localStorage.getItem('uge-form-values'))
          }}
        >
          Check form values
        </Button>
        
        <Button
          onClick={handleSaveToLocalStorage}
        >
          Save to localStorage
        </Button>

        <Button
          type="submit"
        >
          Fill PDFs
        </Button>
      </form>
    </div>
  );
}

export default App;
