import  { useState, useEffect, useRef } from "react";
import { DndContext, useSensor, useSensors,PointerSensor, KeyboardSensor,closestCenter} from "@dnd-kit/core";
import {SortableContext,useSortable, verticalListSortingStrategy,} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { BsThreeDotsVertical } from "react-icons/bs";
import { IoEyeOutline } from "react-icons/io5";
import { Link } from "react-router-dom";
import { usePagination } from "../../contexts/PaginationContext";
import Pagination from "../paginationcontrol/PaginationControls";
import ModalContainer from "../modalContainer/ModalContainer";
import { useDropdown } from "../../contexts/DropdownContext";
import axiosInstance from "../../utils/axiosInstance";
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
const initialColumns = ["Action","#","Name","Study Date", "Patient ID","Report Status","Modality","report verifier", "Viewed",  "Branch", "Image", "Gender", "Series", "Ref Physician", "Institution Name", "Radiologist Group", "Procedure", "Other Comments", "Proc Start","radiologist Name","Study Bodyparts","Report Url","Branch Name", "Machine Name", "Procedure Name", "Study Directory","Study Description",
];

const SortableColumn = ({ id }) => {
  const { attributes, listeners, setNodeRef, transform, transition } =useSortable({ id });

  const style = { transform: CSS.Transform.toString(transform),transition, cursor: "grab", "font-weight": "700", };

  return (
    <th
      className="p-5 text-md font-semibold" ref={setNodeRef} style={style} {...attributes} {...listeners} >
      {id}
    </th>
  );
};

const DragAndDropTable = () => {
  const [columns, setColumns] = useState(initialColumns);
  const [data, setData] = useState([]); 
  const [loading, setLoading] = useState(true); 
  const [error, setError] = useState(null); 
  const [actionDropdownOpen, setActionDropdownOpen] = useState(null); 
  const [commentsDropdownOpen, setCommentsDropdownOpen] = useState(null); 
  const actionDropdownRef = useRef(null); 
  const commentsDropdownRef = useRef(null); 
  const { currentPage, itemsPerPage, setTotalItems } = usePagination();
  const { dropdownData } = useDropdown();
  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor));
  const [isExpanded, setIsExpanded] = useState(false);
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const response = await axiosInstance.get("/studies/");

        if (response.data.success) {
          setData(response.data.data);
        
          setTotalItems(response.data.data.length);
        } else {
          setError("Failed to load data");
        }
      } catch (error) {
        if (error.response && error.response.status === 401) {
          setError("Unauthorized. Please log in again.");
          window.location.href = "/login";
        } else {
          setError("Failed to load data");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [setTotalItems]);

  // Filter data based on dropdown selections
  const filteredDataList = data.filter((row) => {
    const { modality, image, location, reportStatus, filterDate } =
      dropdownData;

    return (
      (!modality || modality === "All" || row.modality === modality) &&
      (!image || image === "All" || row.images === image) &&
      (!location || location === "All" || row.institution_name === location) &&
      (!reportStatus ||
        reportStatus === "All" ||
        row.status_reported === reportStatus) &&
      (!filterDate || filterDate === "All" || row.studydate === filterDate)
    );
  });

  // Paginate data
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedData = filteredDataList.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  const handleDragEnd = (event) => {
    const { active, over } = event;

    if (active.id !== over.id) {
      const oldIndex = columns.indexOf(active.id);
      const newIndex = columns.indexOf(over.id);

      const updatedColumns = [...columns];
      updatedColumns.splice(oldIndex, 1);
      updatedColumns.splice(newIndex, 0, active.id);

      setColumns(updatedColumns);
    }
  };

  const handleActionDropdownToggle = (index) => {
    if (actionDropdownOpen === index) {
      setActionDropdownOpen(null); // Close if already open
    } else {
      setActionDropdownOpen(index);
      setCommentsDropdownOpen(null); // Close Other Comments dropdown if it's open
    }
  };

  const handleCommentsDropdownToggle = (index) => {
    if (commentsDropdownOpen === index) {
      setCommentsDropdownOpen(null); // Close if already open
    } else {
      setCommentsDropdownOpen(index);
      setActionDropdownOpen(null); // Close Action dropdown if it's open
    }
  };

  const [activeModal, setActiveModal] = useState(null); 

  const handleOpenModal = (modalName) => {
    setActiveModal(modalName);
  };

  const handleCloseModal = () => {
    setActiveModal(null);
  };

  const handleDelete = async (study_Inc_ID) => {
    try {
      const response = await axiosInstance.delete(`/studies/${study_Inc_ID}/`);
      if (response.data.success) {
        setData((prevData) => prevData.filter((row) => row.study_Inc_ID !== study_Inc_ID));
       // toast.success(response.data.message || "Study deleted successfully");
        setActiveModal("modal3");
      } else {
        toast.error("Failed to delete the study");
      }
    } catch (error) {
      toast.error("Failed to delete the study");
      setActiveModal(null);
    }
  };




  if (loading) {
    return <div className="">Loading... please signin...</div>;
  }

  if (error) {
    return <div>{error}</div>;
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <div className="overflow-x-auto">
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="colored"
      />
        <table border="1" className="w-full text-center ">
          <thead>
            <SortableContext
              items={columns}
              strategy={verticalListSortingStrategy}
            >
              <tr className="text-md  truncate">
                {columns.map((column) => (
                  <SortableColumn
                    key={column}
                    id={column}
                    className="font-semibold"
                  />
                ))}
              </tr>
            </SortableContext>
          </thead>
          <tbody>
            {paginatedData.map((row, rowIndex) => (
              <tr
                key={rowIndex}
                className={rowIndex % 2 === 0 ? "" : "bg-gray-200"}
              >
                {columns.map((column, columnIndex) => (
                  <td
                    key={columnIndex}
                    className="py-5 relative text-sm font-normal"
                  >
                    {column === "Action" ? (
                      <>
                        <BsThreeDotsVertical
                          onClick={() => handleActionDropdownToggle(rowIndex)}
                        />
                        {actionDropdownOpen === rowIndex && (
                          <div
                            ref={actionDropdownRef}
                            className="absolute bg-white border border-gray-300 shadow-lg p-4 rounded-md mt-2 w-64 z-10"
                          >
                            <ul className="space-y-2">
                              <li className="cursor-pointer hover:bg-gray-100 p-2 rounded-md">
                                <Link
                                  to={`/editstudy/${row?.study_Inc_ID}`}
                                  className="text-blue-600 hover:underline"
                                >
                                  Edit
                                </Link>
                              </li>
                              <li className="cursor-pointer hover:bg-gray-100 p-2 rounded-md">
                                <Link
                                 
                                  className="text-blue-600 hover:underline "
                                  onClick={() => handleDelete(row.study_Inc_ID)}
                                >
                                  Delete
                                </Link>
                              </li>
                              <li className="cursor-pointer hover:bg-gray-100 p-2 rounded-md">
                                <Link
                                  to={`/${row?.study_Inc_ID}/assignstudy`}
                                  className="text-blue-600 hover:underline"
                                >
                                 assign study
                                </Link>
                              </li>
                              <li className="cursor-pointer hover:bg-gray-100 p-2 rounded-md">
                                <Link
                                  to={`/${row?.study_Inc_ID}/mergepatient`}
                                  className="text-blue-600 hover:underline"
                                >
                                 merge patient
                                </Link>
                              </li>
                            </ul>
                          </div>
                        )}
                      </>
                    ) : column === "Other Comments" ? (
                      <>
                        <div
                          className="cursor-pointer"
                          onClick={() => handleCommentsDropdownToggle(rowIndex)}
                        >
                          {row[column] || "No Comments"}
                        </div>
                        {commentsDropdownOpen === rowIndex && (
                          <div
                            ref={commentsDropdownRef}
                            className="absolute bg-white border-2 p-2 z-10 flex flex-col"
                          >
                            <button
                              onClick={() => handleActionClick("Edit", row)}
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleActionClick("Delete", row)}
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </>
                    ) : column === "Name" ? (
                      <span>
                        {row.pat_inc_id_det
                          ? row.pat_inc_id_det.Pat_Name
                          : "N/A"}
                      </span>
                    ) : column === "Study Date" ? (
                      <span>{row.studydate ? row.studydate : "N/A"}</span>
                    ) : column === "#" ? (
                      <span>{row.study_ID ? row.study_ID : "N/A"}</span>
                    ) : column === "Patient ID" ? (
                      <span>
                        {row.pat_inc_id_det ? row.pat_inc_id_det.Pat_ID : "N/A"}
                      </span>
                    ) : column === "Report Status" ? (
                      <span
                        className={
                          row.status_reported?.toLowerCase() === "verified"
                            ? "text-green-500"
                            : row.status_reported?.toLowerCase() === "partial"
                            ? "text-red-500"
                            : ""
                        }
                        style={
                          row.status_reported?.toLowerCase() === "none"
                            ? { color: "#666666" }
                            : {}
                        }
                      >
                        {row.status_reported ? row.status_reported : "N/A"}
                      </span>
                    ) : column === "Modality" ? (
                      <span>{row.modality ? row.modality : "N/A"}</span>
                    ) : column === "Branch" ? (
                      <span>{row.branch_name ? row.branch_name : "N/A"}</span>
                    ) : column === "Image" ? (
                      <span>{row.images ? row.images : "N/A"}</span>
                    ) : column === "Gender" ? (
                      <span>
                        {row.pat_inc_id_det
                          ? row.pat_inc_id_det.Pat_Sex
                          : "N/A"}
                      </span>
                    ) : column === "Series" ? (
                      <span>{row.series ? row.series : "N/A"}</span>
                    ) : column === "Radiologist Group" ? (
                      <span>
                        {/* Check if radiology_group exists and display Rg_Name procedure_name studydate status_reported  */}
                        {row.radiology_group
                          ? row.radiology_group.Rg_Name
                          : "N/A"}
                      </span>
                    ) : column === "Ref Physician" ? (
                      <span>
                        {row.ref_inc ? row.ref_inc.Ref_Phy_Name : "N/A"}
                      </span>
                    ) : column === "Procedure" ? (
                      <span>
                        {row.procedure_name ? row.procedure_name : "N/A"}
                      </span>
                    ) : column === "Proc Start" ? (
                      <span>{row.proc_start ? row.proc_start : "N/A"}</span>
                    ) : column === "radiologist Name" ? (
                      <span>
                        {row.radiologist_name ? row.radiologist_name : "N/A"}
                      </span>
                    ) : column === "Study Bodyparts" ? (
                      <span>
                        {row.study_bodyparts ? row.study_bodyparts : "N/A"}
                      </span>
                    ) : column === "Report Url" ? (
                      <span>{row.report_url ? row.report_url : "N/A"}</span>
                    ) : column === "Branch Name" ? (
                      <span>{row.branch_name ? row.branch_name : "N/A"}</span>
                    ) : column === "Machine Name" ? (
                      <span>{row.machine_name ? row.machine_name : "N/A"}</span>
                    ) : column === "Procedure Name" ? (
                      <span>
                        {row.procedure_name ? row.procedure_name : "N/A"}
                      </span>
                    ) : column === "Institution Name" ? (
                      <span>
                        {row.institution_name ? row.institution_name : "N/A"}
                      </span>
                    ) : column === "Study Description" ? (
                      <span>
                        {row.study_description ? row.study_description : "N/A"}
                      </span>
                    ) : column === "Study Directory" ? (
                      <span>
                        {row.study_directory ? (
                          <>
                            {isExpanded
                              ? row.study_directory
                              : row.study_directory.slice(0, 50) + "..."}
                            <button
                              onClick={() => setIsExpanded(!isExpanded)}
                              className="text-blue-500 underline ml-2"
                            >
                              {isExpanded ? "Show Less" : "View More"}
                            </button>
                          </>
                        ) : (
                          "N/A"
                        )}
                      </span>
                    ) : column === "Institution" ? (
                      <span>
                        {row.institution_name ? row.institution_name : "N/A"}
                      </span>
                    ) : column === "report verifier" ? (
                      <span>
                        {row.report_verifier ? row.report_verifier : "N/A"}
                      </span>
                    ) : column === "Viewed" ? (
                      <div className="cursor-pointer text-center flex items-center justify-center">
                        <IoEyeOutline
                          onClick={() => handleActionClick("Edit", row)}
                        />
                      </div>
                    ) : column === "Report Status" ? (
                      <span
                        className={`font-semibold ${
                          row[column] === "Completed"
                            ? "text-blue-500"
                            : "text-red-500"
                        }`}
                      >
                        {row[column]}
                      </span>
                    ) : (
                      row[column]
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-5 mb-5">
          <Pagination totalItems={filteredDataList.length} />
        </div>
      </div>
    
      <ModalContainer
        activeModal={activeModal}
        handleCloseModal={handleCloseModal}
        handleOpenModal={handleOpenModal}
      />
    
    </DndContext>
  );
};

export default DragAndDropTable;
