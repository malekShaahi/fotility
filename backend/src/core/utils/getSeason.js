const getSeasonfLeauge = (year = new Date()) => {
  const formatedYear = `${year.getFullYear()}/${year.getFullYear() + 1}`;

  console.log(formatedYear);

  return {
    withNextYear: formatedYear,
    fullYear: year.getFullYear(),
  };
};

export default getSeasonfLeauge;
