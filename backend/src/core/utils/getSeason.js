const getSeasonfLeauge = (year = new Date()) => {
  const formatedYear = `${year.getFullYear()}/${year.getFullYear() + 1}`;
  const oldSeasson = `${year.getFullYear() - 1}/${year.getFullYear()}`;

  console.log(formatedYear);

  return {
    withNextYear: formatedYear,
    fullYear: year.getFullYear(),
    previousChapter: oldSeasson,
    lastYear: year.getFullYear() - 1,
  };
};

export default getSeasonfLeauge;
