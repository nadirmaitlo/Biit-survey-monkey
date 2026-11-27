import React, { useState } from 'react';
import './SelectPopulation.css';

const SelectPopulation = ({ onNavigate, onContinue }) => {
  const [selectedType, setSelectedType] = useState('targeted-student');

  const [disciplines, setDisciplines] = useState({
    Bsse: true,
    Bsc: false,
    Bsai: false,
    Bsit: false
  });

  const [teacherDisciplines, setTeacherDisciplines] = useState({
    Bsse: true,
    Bsc: false,
    Bsai: false,
    Bsit: false,
    General: false
  });

  const [adminDisciplines, setAdminDisciplines] = useState({
    AcademicAdmin: true,
    ExamDept: false,
    HRDept: false,
    ITAdmin: false
  });

  const [instituteDisciplines, setInstituteDisciplines] = useState({
    AllStudents: true,
    AllFaculty: true,
    AllStaff: true
  });

  // Global Department-wise Gender Selection State ('All', 'M', 'F')
  const [departmentGenders, setDepartmentGenders] = useState({
    Bsse: 'All',
    Bsc: 'All',
    Bsai: 'All',
    Bsit: 'All'
  });

  const initialSemestersState = (isSelected = true) => {
    const semestersObj = {};
    [1, 2, 3, 4, 5, 6, 7, 8].forEach(sem => {
      semestersObj[sem] = { 
        selected: isSelected, 
        section: 'A', 
        minCgpa: 0.0,
        maxCgpa: 4.0,
        minMarks: 363,
        maxMarks: 1100
      };
    });
    return semestersObj;
  };

  const [semesters, setSemesters] = useState({
    Bsse: initialSemestersState(true),
    Bsc: initialSemestersState(true),
    Bsai: initialSemestersState(true),
    Bsit: initialSemestersState(true)
  });

  const [expandedDept, setExpandedDept] = useState(null);

  const surveyTypes = [
    { id: 'administration', label: 'Administration', icon: '🏢' },
    { id: 'faculty-teachers', label: 'Faculty & Teachers', icon: '👨‍🏫' },
    { id: 'entire-institute', label: 'Entire Institute', icon: '🏫' },
    { id: 'targeted-student', label: 'Targeted Student', icon: '👥' }
  ];

  const disciplinesOptions = [
    { id: 'Bsse', label: 'BSSE', subtitle: 'Software Engineering' },
    { id: 'Bsc', label: 'BSCS', subtitle: 'Computer Science' },
    { id: 'Bsai', label: 'BSAI', subtitle: 'Artificial Intelligence' },
    { id: 'Bsit', label: 'BSIT', subtitle: 'Information Technology' }
  ];

  const teacherDisciplinesOptions = [
    { id: 'Bsse', label: 'BSSE Faculty', subtitle: 'Software Engineering Department Teachers' },
    { id: 'Bsc', label: 'BSCS Faculty', subtitle: 'Computer Science Department Teachers' },
    { id: 'Bsai', label: 'BSAI Faculty', subtitle: 'Artificial Intelligence Department Teachers' },
    { id: 'Bsit', label: 'BSIT Faculty', subtitle: 'Information Technology Department Teachers' },
    { id: 'General', label: 'General / Visiting Faculty', subtitle: 'Visiting & Non-Departmental Instructors' }
  ];

  const adminDisciplinesOptions = [
    { id: 'AcademicAdmin', label: 'Academic Administration', subtitle: 'Academics Office & Coordinators' },
    { id: 'ExamDept', label: 'Examination Department', subtitle: 'Controller of Exams & Staff' },
    { id: 'HRDept', label: 'HR Department', subtitle: 'Human Resources & Management' },
    { id: 'ITAdmin', label: 'IT Administration', subtitle: 'Network & System Administrators' }
  ];

  const instituteDisciplinesOptions = [
    { id: 'AllStudents', label: 'All Institute Students', subtitle: 'All enrolled students across all departments' },
    { id: 'AllFaculty', label: 'All Institute Faculty', subtitle: 'All permanent and visiting teachers' },
    { id: 'AllStaff', label: 'All Institute Staff', subtitle: 'All administration and support staff' }
  ];

  const allSemesters = [1, 2, 3, 4, 5, 6, 7, 8];
  const sectionsList = ['A', 'B', 'C', 'D'];
  
  const genderList = [
    { label: 'All Students', value: 'All' },
    { label: 'Male Only', value: 'M' },
    { label: 'Female Only', value: 'F' }
  ];

  const handleTypeSelect = (typeId) => {
    setSelectedType(typeId);
    setExpandedDept(null); 
  };

  const handleDisciplineChange = (disciplineId, e) => {
    e.stopPropagation(); 
    setDisciplines(prev => {
      const isChecked = !prev[disciplineId];
      setSemesters(s => {
        const updatedDept = { ...s[disciplineId] };
        allSemesters.forEach(sem => {
          updatedDept[sem] = { ...updatedDept[sem], selected: isChecked };
        });
        return { ...s, [disciplineId]: updatedDept };
      });
      return { ...prev, [disciplineId]: isChecked };
    });
  };

  const handleTeacherDisciplineChange = (disciplineId, e) => {
    e.stopPropagation();
    setTeacherDisciplines(prev => ({ ...prev, [disciplineId]: !prev[disciplineId] }));
  };

  const handleAdminDisciplineChange = (disciplineId, e) => {
    e.stopPropagation();
    setAdminDisciplines(prev => ({ ...prev, [disciplineId]: !prev[disciplineId] }));
  };

  const handleInstituteDisciplineChange = (disciplineId, e) => {
    e.stopPropagation();
    setInstituteDisciplines(prev => ({ ...prev, [disciplineId]: !prev[disciplineId] }));
  };

  const handleDeptGenderChange = (deptId, genderVal) => {
    setDepartmentGenders(prev => ({ ...prev, [deptId]: genderVal }));
  };

  const handleSemesterChange = (deptId, sem, e) => {
    e.stopPropagation(); 
    setSemesters(prev => {
      const currentSemState = prev[deptId][sem];
      const newSelectedState = !currentSemState.selected;

      const updatedDeptSemesters = {
        ...prev[deptId],
        [sem]: { ...currentSemState, selected: newSelectedState }
      };

      const hasAnySelected = Object.values(updatedDeptSemesters).some(s => s.selected);
      setDisciplines(d => ({ ...d, [deptId]: hasAnySelected }));

      return { ...prev, [deptId]: updatedDeptSemesters };
    });
  };

  const handleSemFilterChange = (deptId, sem, field, value) => {
    setSemesters(prev => ({
      ...prev,
      [deptId]: {
        ...prev[deptId],
        [sem]: { ...prev[deptId][sem], [field]: value }
      }
    }));
  };

  const handleSelectAll = () => {
    if (selectedType === 'faculty-teachers') {
      setTeacherDisciplines({ Bsse: true, Bsc: true, Bsai: true, Bsit: true, General: true });
    } else if (selectedType === 'administration') {
      setAdminDisciplines({ AcademicAdmin: true, ExamDept: true, HRDept: true, ITAdmin: true });
    } else if (selectedType === 'entire-institute') {
      setInstituteDisciplines({ AllStudents: true, AllFaculty: true, AllStaff: true });
    } else {
      setDisciplines({ Bsse: true, Bsc: true, Bsai: true, Bsit: true });
      setSemesters({
        Bsse: initialSemestersState(true),
        Bsc: initialSemestersState(true),
        Bsai: initialSemestersState(true),
        Bsit: initialSemestersState(true)
      });
    }
  };

  const handleClear = () => {
    if (selectedType === 'faculty-teachers') {
      setTeacherDisciplines({ Bsse: false, Bsc: false, Bsai: false, Bsit: false, General: false });
    } else if (selectedType === 'administration') {
      setAdminDisciplines({ AcademicAdmin: false, ExamDept: false, HRDept: false, ITAdmin: false });
    } else if (selectedType === 'entire-institute') {
      setInstituteDisciplines({ AllStudents: false, AllFaculty: false, AllStaff: false });
    } else {
      setDisciplines({ Bsse: false, Bsc: false, Bsai: false, Bsit: false });
      setSemesters({
        Bsse: initialSemestersState(false),
        Bsc: initialSemestersState(false),
        Bsai: initialSemestersState(false),
        Bsit: initialSemestersState(false)
      });
    }
    setExpandedDept(null);
  };

  const handleContinue = () => {
    const selectedTypeObj = surveyTypes.find(type => type.id === selectedType);
    const targetUserType = selectedTypeObj ? selectedTypeObj.label : selectedType;

    let data = {};

    if (selectedType === 'faculty-teachers') {
      const selectedTeacherList = Object.keys(teacherDisciplines).filter(key => teacherDisciplines[key]);
      data = { 
        surveyType: selectedType, 
        targetUserType, 
        targetDept: selectedTeacherList.join(','), 
        targetDisciplines: selectedTeacherList.join(','),
        targetGender: 'All',
        Section: 'All',
        CGPA: 0.00,
        Marks: 0
      };
    } else if (selectedType === 'administration') {
      const selectedAdminList = Object.keys(adminDisciplines).filter(key => adminDisciplines[key]);
      data = { 
        surveyType: selectedType, 
        targetUserType, 
        targetDept: selectedAdminList.join(','), 
        targetDisciplines: selectedAdminList.join(','),
        targetGender: 'All',
        Section: 'All',
        CGPA: 0.00,
        Marks: 0
      };
    } else if (selectedType === 'entire-institute') {
      const selectedInstituteList = Object.keys(instituteDisciplines).filter(key => instituteDisciplines[key]);
      data = { 
        surveyType: selectedType, 
        targetUserType, 
        targetDept: selectedInstituteList.join(','), 
        targetDisciplines: selectedInstituteList.join(','),
        targetGender: 'All',
        Section: 'All',
        CGPA: 0.00,
        Marks: 0
      };
    } else {
      const activeDepts = Object.keys(disciplines).filter(key => disciplines[key]);
      let sectionsArr = [];
      let semestersArr = [];
      let genderArr = [];
      let numericCgpa = 4.00;
      let numericMarks = 1100;

      activeDepts.forEach(dept => {
        if (departmentGenders[dept]) {
          genderArr.push(departmentGenders[dept]);
        }
        allSemesters.forEach(sem => {
          const semObj = semesters[dept][sem];
          if (semObj.selected) {
            semestersArr.push(sem.toString());
            if (semObj.section) sectionsArr.push(semObj.section);
            if (sem === 1) {
              if (semObj.maxMarks !== undefined) {
                numericMarks = parseInt(semObj.maxMarks, 10);
              }
            } else {
              if (semObj.maxCgpa !== undefined) {
                numericCgpa = parseFloat(semObj.maxCgpa);
              }
            }
          }
        });
      });

      data = {
        surveyType: selectedType,
        targetUserType,
        targetDept: activeDepts.join(','),
        targetDisciplines: semestersArr.length > 0 ? semestersArr.join(',') : '1-8',
        targetGender: genderArr.length > 0 ? [...new Set(genderArr)].join(',') : 'All',
        Section: sectionsArr.length > 0 ? [...new Set(sectionsArr)].join(',') : 'All',
        CGPA: numericCgpa,
        Marks: numericMarks
      };
    }

    console.log('='.repeat(50));
    console.log('📤 Final Payload to CreateSurvey:', data);
    console.log('='.repeat(50));
    
    if (onContinue) {
      onContinue(data);
    }
  };

  return (
    <div className="select-population-wrapper">
      <div className="select-population-container">
        
        <header className="population-header">
          <button className="back-btn" onClick={() => onNavigate('createSurvey')}>←</button>
          <h1 className="header-title">Select Population</h1>
        </header>

        <div className="population-content">
          <section className="survey-type-section">
            <h2 className="section-heading">Survey Type</h2>
            <p className="section-subtitle">Who are you targeting with this survey?</p>
            <div className="survey-type-grid">
              {surveyTypes.map(type => (
                <button
                  key={type.id}
                  className={`survey-type-btn ${selectedType === type.id ? 'selected' : ''}`}
                  onClick={() => handleTypeSelect(type.id)}
                  style={{ backgroundColor: 'white', borderColor: selectedType === type.id ? '#2e7d32' : '#ddd', color: '#2e7d32' }}
                >
                  <div className="type-icon">{type.icon}</div>
                  <div className="type-label" style={{ color: '#333' }}>{type.label}</div>
                </button>
              ))}
            </div>
          </section>

          {selectedType === 'faculty-teachers' ? (
            <section className="disciplines-section">
              <div className="disciplines-header">
                <div>
                  <h2 className="section-heading">Faculty Departments</h2>
                  <p className="section-subtitle">Select applicable teacher categories</p>
                </div>
                <div className="action-buttons">
                  <button className="action-btn select-all-btn" onClick={handleSelectAll}>Select All</button>
                  <button className="action-btn clear-btn" onClick={handleClear}>Clear</button>
                </div>
              </div>
              <div className="disciplines-list">
                {teacherDisciplinesOptions.map(discipline => (
                  <div key={discipline.id} className="discipline-card-wrapper" style={{ backgroundColor: 'white' }}>
                    <div className="discipline-item" style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px' }}>
                      <div className="discipline-info">
                        <div className="discipline-name">{discipline.label}</div>
                        <div className="discipline-subtitle">{discipline.subtitle}</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={teacherDisciplines[discipline.id]}
                        onChange={(e) => handleTeacherDisciplineChange(discipline.id, e)}
                        style={{ accentColor: '#2e7d32', width: '18px', height: '18px', cursor: 'pointer' }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : selectedType === 'administration' ? (
            <section className="disciplines-section">
              <div className="disciplines-header">
                <div>
                  <h2 className="section-heading">Administration Units</h2>
                  <p className="section-subtitle">Select applicable administrative departments</p>
                </div>
                <div className="action-buttons">
                  <button className="action-btn select-all-btn" onClick={handleSelectAll}>Select All</button>
                  <button className="action-btn clear-btn" onClick={handleClear}>Clear</button>
                </div>
              </div>
              <div className="disciplines-list">
                {adminDisciplinesOptions.map(discipline => (
                  <div key={discipline.id} className="discipline-card-wrapper" style={{ backgroundColor: 'white' }}>
                    <div className="discipline-item" style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px' }}>
                      <div className="discipline-info">
                        <div className="discipline-name">{discipline.label}</div>
                        <div className="discipline-subtitle">{discipline.subtitle}</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={adminDisciplines[discipline.id]}
                        onChange={(e) => handleAdminDisciplineChange(discipline.id, e)}
                        style={{ accentColor: '#2e7d32', width: '18px', height: '18px', cursor: 'pointer' }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : selectedType === 'entire-institute' ? (
            <section className="disciplines-section">
              <div className="disciplines-header">
                <div>
                  <h2 className="section-heading">Institute Scope</h2>
                  <p className="section-subtitle">Select institute-wide categories</p>
                </div>
                <div className="action-buttons">
                  <button className="action-btn select-all-btn" onClick={handleSelectAll}>Select All</button>
                  <button className="action-btn clear-btn" onClick={handleClear}>Clear</button>
                </div>
              </div>
              <div className="disciplines-list">
                {instituteDisciplinesOptions.map(discipline => (
                  <div key={discipline.id} className="discipline-card-wrapper" style={{ backgroundColor: 'white' }}>
                    <div className="discipline-item" style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px' }}>
                      <div className="discipline-info">
                        <div className="discipline-name">{discipline.label}</div>
                        <div className="discipline-subtitle">{discipline.subtitle}</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={instituteDisciplines[discipline.id]}
                        onChange={(e) => handleInstituteDisciplineChange(discipline.id, e)}
                        style={{ accentColor: '#2e7d32', width: '18px', height: '18px', cursor: 'pointer' }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : (
            <section className="disciplines-section">
              <div className="disciplines-header">
                <div>
                  <h2 className="section-heading">Disciplines</h2>
                  <p className="section-subtitle">Select applicable departments</p>
                </div>
                <div className="action-buttons">
                  <button className="action-btn select-all-btn" onClick={handleSelectAll}>Select All</button>
                  <button className="action-btn clear-btn" onClick={handleClear}>Clear</button>
                </div>
              </div>

              <div className="disciplines-list">
                {disciplinesOptions.map(discipline => (
                  <div key={discipline.id} className="discipline-card-wrapper" style={{ backgroundColor: 'white' }}>
                    
                    <div 
                      className={`discipline-item ${expandedDept === discipline.id ? 'expanded' : ''}`}
                      onClick={() => setExpandedDept(expandedDept === discipline.id ? null : discipline.id)}
                      style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'white', padding: '15px' }}
                    >
                      <div className="discipline-info">
                        <div className="discipline-name">{discipline.label}</div>
                        <div className="discipline-subtitle">{discipline.subtitle}</div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '12px', color: '#666' }}>{expandedDept === discipline.id ? '▲' : '▼'}</span>
                        <input
                          type="checkbox"
                          className="discipline-checkbox"
                          checked={disciplines[discipline.id]}
                          onChange={(e) => handleDisciplineChange(discipline.id, e)}
                          style={{ accentColor: '#2e7d32', width: '18px', height: '18px', cursor: 'pointer' }}
                        />
                      </div>
                    </div>

                    {expandedDept === discipline.id && (
                      <div className="semesters-dropdown" style={{ backgroundColor: '#fafafa', padding: '15px' }}>
                        
                        {/* Gender Targeting */}
                        <div style={{ marginBottom: '15px', padding: '10px', background: 'white', borderRadius: '8px', border: '1px solid #ddd' }}>
                          <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#333', display: 'block', marginBottom: '6px' }}>Gender Targeting</span>
                          <div className="gender-tabs-container" style={{ display: 'flex', gap: '6px' }}>
                            {genderList.map(g => (
                              <button 
                                key={g.value} 
                                type="button" 
                                className={`gender-tab-btn ${departmentGenders[discipline.id] === g.value ? 'active' : ''}`} 
                                onClick={() => handleDeptGenderChange(discipline.id, g.value)}
                              >
                                {g.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <p style={{ margin: '0 0 10px 5px', fontSize: '13px', color: '#555', fontWeight: 'bold' }}>
                          Select Semesters (1 to 8) & Filters:
                        </p>

                        <div className="semesters-grid" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          {allSemesters.map(sem => {
                            const semData = semesters[discipline.id][sem];
                            return (
                              <div key={sem} style={{ display: 'flex', flexDirection: 'column', padding: '12px', backgroundColor: semData.selected ? '#f1f8e9' : 'white', border: '1px solid #ddd', borderRadius: '8px', gap: '10px' }}>
                                
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={(e) => handleSemesterChange(discipline.id, sem, e)}>
                                  <span style={{ fontSize: '14px', color: '#333', fontWeight: 'bold' }}>Semester {sem}</span>
                                  <input
                                    type="checkbox"
                                    checked={semData.selected}
                                    onChange={(e) => handleSemesterChange(discipline.id, sem, e)}
                                    style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#2e7d32' }}
                                  />
                                </div>

                                {semData.selected && (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', borderTop: '1px solid #e0e0e0', paddingTop: '10px' }}>
                                    
                                    <div>
                                      <span style={{ fontSize: '11px', fontWeight: '600', color: '#555' }}>Section:</span>
                                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '4px' }}>
                                        {sectionsList.map(sec => (
                                          <button key={sec} type="button" className={`filter-chip ${semData.section === sec ? 'active' : ''}`} onClick={() => handleSemFilterChange(discipline.id, sem, 'section', sec)}>
                                            {sec}
                                          </button>
                                        ))}
                                      </div>
                                    </div>

                                    {sem === 1 ? (
                                      <div className="cgpa-card-box" style={{ padding: '10px', background: 'white', borderRadius: '8px', border: '1px solid #ddd' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                          <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#333' }}>Marks Range</span>
                                          <span className="cgpa-badge">{semData.minMarks} — {semData.maxMarks}</span>
                                        </div>
                                        <input 
                                          type="range" 
                                          min="363" 
                                          max="1100" 
                                          step="1" 
                                          value={semData.maxMarks} 
                                          onChange={(e) => handleSemFilterChange(discipline.id, sem, 'maxMarks', parseInt(e.target.value, 10))}
                                          style={{ width: '100%', accentColor: '#2e7d32', marginTop: '8px' }}
                                        />
                                      </div>
                                    ) : (
                                      <div className="cgpa-card-box" style={{ padding: '10px', background: 'white', borderRadius: '8px', border: '1px solid #ddd' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                          <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#333' }}>CGPA Range</span>
                                          <span className="cgpa-badge">{semData.minCgpa.toFixed(2)} — {semData.maxCgpa.toFixed(2)}</span>
                                        </div>
                                        <input 
                                          type="range" 
                                          min="0" 
                                          max="4" 
                                          step="0.01" 
                                          value={semData.maxCgpa} 
                                          onChange={(e) => handleSemFilterChange(discipline.id, sem, 'maxCgpa', parseFloat(e.target.value))}
                                          style={{ width: '100%', accentColor: '#2e7d32', marginTop: '8px' }}
                                        />
                                      </div>
                                    )}

                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <button className="continue-btn" onClick={handleContinue} style={{ backgroundColor: '#2e7d32', color: 'white', padding: '15px', borderRadius: '10px', fontSize: '16px', fontWeight: 'bold', border: 'none', cursor: 'pointer', width: '100%', marginTop: '20px' }}>
          Save & Continue →
        </button>

      </div>
    </div>
  );
};

export default SelectPopulation;