type EstrelasProps = { 
  nota: number 
} 

export function Estrelas({ nota }: EstrelasProps) { 
  return ( 
    <span aria-label={`Nota ${nota} de 5`}> 
      {"\u2605".repeat(nota)} 
      {"\u2606".repeat(5 - nota)} 
    </span> 
  ) 
} 
